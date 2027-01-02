# Run interactively in PowerShell 7. Credentials never enter command-line arguments.
# No secrets are written to disk. Only a fixed project and provider are supported.
#Requires -Version 7.0
[CmdletBinding()]
param([switch]$SelfTest)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$project = 'stvxrheakkrnytwpdpht'
$api = "https://api.supabase.com/v1/projects/$project/config/auth"
$callbackUrl = 'https://skillbox-abhinav28birajdar--otp.expo.app/auth/callback'
$templates = Join-Path $PSScriptRoot '../supabase/templates'
function Read-PrivateInput([string]$Prompt) {
    $val = Read-Host -Prompt $Prompt -AsSecureString
    try { return [Net.NetworkCredential]::new('', $val).Password.Trim() }
    finally { $val.Dispose() }
}
function Get-MailPatch($Current, [string]$Sender, [string]$Login, [string]$Key) {
    if ($Current.mailer_autoconfirm -ne $false -or !$Current.external_email_enabled -or $Current.disable_signup -or $Current.hook_send_email_enabled) {
        throw 'Check email provider, confirmation and signup settings first.'
    }
    if ($Current.smtp_host -and $Current.smtp_host -ne 'smtp-relay.brevo.com') {
        throw 'Custom SMTP already configured.'
    }
    if ($Sender -notmatch '^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$' -or
        $Login -notmatch '^\S+$' -or $Key.Length -lt 12 -or $Key -match '\s|^sb[p_]|^xkeysib-') {
        throw 'Invalid Brevo settings.'
    }
    $patch = @{
        smtp_host = 'smtp-relay.brevo.com'
        smtp_port = '587'
        smtp_admin_email = $Sender
        smtp_sender_name = 'SkillBOX'
        smtp_user = $Login
        smtp_pass = $Key
        mailer_subjects_confirmation = 'Confirm your SkillBOX email'
        mailer_subjects_recovery = 'Reset your SkillBOX password'
    }
    foreach ($kind in @('confirmation','recovery')) {
        $html = (Get-Content (Join-Path $templates "$kind.html") -Raw -Encoding utf8).Trim()
        if (!$html.Contains('{{ .Token }}') -or $html -match '(?i)<(script|iframe)|https?://|\.ConfirmationURL') {
            throw 'Unexpected template contents.'
        }
        $patch["mailer_templates_" + $kind + "_content"] = $html
    }
    $urls = @(([string]$Current.uri_allow_list).Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    if ($urls -cnotcontains $callbackUrl) { $patch.uri_allow_list = ($urls + $callbackUrl) -join ',' }
    return $patch
}
function Test-MailPatch($Config, $Patch) {
    foreach ($field in $Patch.Keys) {
        if ($field -eq 'smtp_pass' -or $field -eq 'uri_allow_list') { continue }
        if (([string]$Config.$field).Replace("`r",'').Trim() -cne ([string]$Patch[$field]).Replace("`r",'').Trim()) {
            return $false
        }
    }
    $urls = ([string]$Config.uri_allow_list).Split(',').Trim()
    foreach ($url in @($callbackUrl) + @(([string]$Patch.uri_allow_list).Split(','))) {
        if ($url -and $urls -cnotcontains $url) { return $false }
    }
    return ($Config.mailer_autoconfirm -eq $false -and $Config.external_email_enabled -and !$Config.disable_signup)
}
if ($SelfTest) {
    $sample = @{mailer_autoconfirm=$false; external_email_enabled=$true; uri_allow_list='skillbox://auth/callback,http://localhost:8081/auth/callback'}
    $invocation = { Get-MailPatch $sample 'test@example.invalid' 'test' 'synthetic-input' }
    $testPatch = & $invocation
    if ($testPatch.Count -ne 11 -or $testPatch.uri_allow_list -ne ($sample.uri_allow_list + ',' + $callbackUrl)) { throw 'Unexpected patch scope' }
    $after = $sample.Clone()
    foreach ($k in $testPatch.Keys) { if ($k -ne 'smtp_pass') { $after[$k] = $testPatch[$k] } }
    if (!(Test-MailPatch $after $testPatch)) { throw 'Readback failed' }
    $after.uri_allow_list = $callbackUrl
    if (Test-MailPatch $after $testPatch) { throw 'Lost callbacks' }
    $sample.uri_allow_list = $testPatch.uri_allow_list
    if ((& $invocation).ContainsKey('uri_allow_list')) { throw 'Duplicate redirect' }
    foreach ($guard in @('disable_signup','hook_send_email_enabled','mailer_autoconfirm','smtp_host')) {
        $sample[$guard] = if ($guard -eq 'smtp_host') { 'smtp.example.invalid' } else { $true }
        $blocked = $false
        try { $null = & $invocation } catch { $blocked = $true }
        if (!$blocked) { throw 'Missing safety check' }
        $sample[$guard] = $false
    }
    Write-Output 'PASS isolated mail setup checks. No remote requests.'
    return
}
$Host.UI.RawUI.WindowTitle = 'SkillBOX - private Brevo setup'
$status = Join-Path $env:LOCALAPPDATA 'SkillBOX/mail-setup-status.txt'
function Show-SetupStatus([string]$Text) {
    Set-Content -LiteralPath $status -Value $Text
    Write-Host $Text
}
function Invoke-AuthConfig([hashtable]$Changes) {
    $options = @{ Uri=$api; Headers=@{Authorization="Bearer $token"}; TimeoutSec=30; MaximumRedirection=0; Verbose=$false; Debug=$false }
    if ($Changes) {
        $options.Method = 'Patch'
        $options.ContentType = 'application/json; charset=utf-8'
        $options.Body = [Text.Encoding]::UTF8.GetBytes(($Changes | ConvertTo-Json -Compress))
    }
    return Invoke-RestMethod @options
}
try {
    Write-Host "SkillBOX  |  $project  |  Free Brevo SMTP"
    Write-Host 'Use a short-lived Supabase personal access token from https://supabase.com/dashboard/account/tokens'
    Write-Host 'Only this project is contacted. Revoke the token afterward. Close the window to cancel.'
    Show-SetupStatus 'Waiting for private setup'
    $stage = 'checking the token format'
    $token = Read-PrivateInput 'Supabase management token (hidden)'
    if ($token -notmatch '^sbp_[A-Za-z0-9_-]+$') { Show-SetupStatus 'Invalid management token format. No changes.'; return }
    $stage = 'reading project'
    $current = Invoke-AuthConfig
    Show-SetupStatus 'Connected to SkillBOX. Waiting for Brevo details'
    $stage = 'collecting sender information'
    $sender = Read-Host 'Verified Brevo sender email'
    $login = Read-PrivateInput 'Brevo SMTP login (hidden)'
    $key = Read-PrivateInput 'Brevo SMTP key (hidden, not an API key)'
    $stage = 'validating sender, templates and existing settings'
    $patch = Get-MailPatch $current $sender.Trim() $login $key
    Write-Host "Apply Brevo SMTP port 587, sender $sender, both OTP templates and this exact callback?"
    Write-Host $callbackUrl
    if ((Read-Host 'Type APPLY to save') -cne 'APPLY') { Show-SetupStatus 'Cancelled without saving.'; return }
    $stage = 'rechecking configuration'
    $fresh = Invoke-AuthConfig
    if ($fresh.uri_allow_list -cne $current.uri_allow_list -or $fresh.smtp_host -cne $current.smtp_host) { throw 'Configuration changed' }
    $patch = Get-MailPatch $fresh $sender.Trim() $login $key
    $stage = 'saving Auth configuration'
    $null = Invoke-AuthConfig $patch
    $stage = 'checking saved configuration'
    $readback = Invoke-AuthConfig
    if (Test-MailPatch $readback $patch) { Show-SetupStatus 'Saved and verified mail settings. Inbox test required.' }
    else { Show-SetupStatus 'Saved. Review the SMTP and Auth template fields in Supabase before testing.' }
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Show-SetupStatus "Setup stopped while $stage (HTTP $code). Review Supabase before retrying."
} finally {
    $token = $login = $key = $patch = $fresh = $current = $readback = $null
    Write-Host 'Revoke your short-lived management token in Supabase. Never share it in chat.'
    $null = Read-Host 'Press Enter to close'
}
