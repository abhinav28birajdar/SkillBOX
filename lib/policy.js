/** @param {string | undefined} raw */
function policyUrl(raw) {
  if (!raw || !/^https:\/\/[^/?#\s]+\/[^\s]*$/i.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /(^|\.)(example\.(com|net|org)|localhost|local|test|invalid|example)$/i.test(
        url.hostname,
      )
    )
      return null;
    // Migrate values in already provisioned build environments.
    const repo = "https://github.com/abhinav28birajdar/SkillBOX/blob/master/";
    if (url.href === repo + "docs/TERMS.md")
      return repo + "README.md#skillbox-terms-of-use";
    if (url.href === repo + "docs/PRIVACY.md")
      return repo + "README.md#skillbox-privacy-policy";
    return url.href;
  } catch {
    return null;
  }
}
module.exports = { policyUrl };
