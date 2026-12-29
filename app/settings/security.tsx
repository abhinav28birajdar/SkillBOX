import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Action,
  Label,
  MenuRow,
  Field,
  useRows,
} from "@/components/platform/ui";
import { FactorCode } from "@/components/platform/TwoFactor";
import { PasswordChange } from "@/components/platform/PasswordChange";
import { db, read } from "@/lib/client";
import { callback } from "@/components/platform/signin";
type Device = { current: boolean; started: string; last_seen: string | null };
export default function Security() {
  const { user, session } = useAuth(),
    [email, setEmail] = useState(""),
    [phone, setPhone] = useState(""),
    [code, enter] = useState(""),
    [sent, send] = useState(""),
    [notice, show] = useState(""),
    [setup, set] = useState<{ id: string; secret: string }>(),
    [disable, confirm] = useState("");
  const { status, value, refresh } = useRows(async () => {
    const factors = await db.auth.mfa.listFactors();
    if (factors.error) throw factors.error;
    return factors.data;
  }, user!.id);
  const sessions = useRows(
    async () => JSON.parse(await read(db.rpc("my_sessions", {}))) as Device[],
    user!.id,
  );
  return (
    <Page title="Sign-in and security">
      <Panel>
        <Label title>Email address</Label>
        <Label>{session?.user.email}</Label>
        <Field
          label="New email"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Action
          label="Request email change"
          onPress={async () => {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
              throw Error("Enter a valid email address.");
            const { error } = await db.auth.updateUser(
              { email: email.trim() },
              { emailRedirectTo: callback() },
            );
            if (error) throw error;
            setEmail("");
            show("Check both email inboxes for confirmation instructions.");
          }}
        />
        {!!notice && <Label>{notice}</Label>}
      </Panel>
      <Panel>
        <Label title>Phone number</Label>
        <Label muted>
          Verification requires SMS delivery to be enabled by the service.
        </Label>
        <Field
          label="Number with country code"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(v) => {
            setPhone(v);
            send("");
            enter("");
          }}
        />
        <Action
          label="Request SMS code"
          onPress={async () => {
            if (!/^\+[1-9]\d{7,14}$/.test(phone))
              throw Error("Include +, country code and number without spaces.");
            const { error } = await db.auth.updateUser({ phone });
            if (error) throw error;
            send(phone);
          }}
        />
        {!!sent && (
          <>
            <Field
              label="SMS code"
              value={code}
              onChangeText={enter}
              keyboardType="number-pad"
            />
            <Action
              label="Confirm phone number"
              onPress={async () => {
                const { error } = await db.auth.verifyOtp({
                  type: "phone_change",
                  phone: sent,
                  token: code.trim(),
                });
                if (error) throw error;
                send("");
                enter("");
                setPhone("");
                show("Phone number verified.");
              }}
            />
          </>
        )}
      </Panel>
      <PasswordChange />
      <Panel>
        <Label title>Two-factor authentication</Label>
        {status}
        {sessions.value && value && value.totp.length === 0 && !setup && (
          <Action
            label="Add authenticator"
            onPress={async () => {
              const { data, error } = await db.auth.mfa.enroll({
                factorType: "totp",
                issuer: "SkillBOX",
                friendlyName: "SkillBOX " + Date.now(),
              });
              if (error) throw error;
              set({ id: data.id, secret: data.totp.secret });
            }}
          />
        )}
        {setup && (
          <>
            <Label>
              Enter this setup key in your authenticator app. Keep it private.
            </Label>
            <Label>{setup.secret}</Label>
            <FactorCode
              id={setup.id}
              done={() => {
                set(undefined);
                refresh();
              }}
            />
            <Action
              quiet
              label="Cancel setup"
              onPress={async () => {
                const { error } = await db.auth.mfa.unenroll({
                  factorId: setup.id,
                });
                if (error) throw error;
                set(undefined);
                refresh();
              }}
            />
          </>
        )}
        {value?.totp.map((f) => (
          <Action
            key={f.id}
            quiet
            label={
              disable === f.id
                ? "Confirm removal"
                : "Remove authenticator " + (f.friendly_name || "")
            }
            onPress={async () => {
              if (disable !== f.id) {
                confirm(f.id);
                return;
              }
              const { error } = await db.auth.mfa.unenroll({ factorId: f.id });
              if (error) throw error;
              confirm("");
              refresh();
            }}
          />
        ))}
      </Panel>
      <Panel>
        <Label title>Active sessions</Label>
        {sessions.status}
        {sessions.value?.map((s, i) => (
          <Label key={i}>
            {s.current ? "This device" : "Other device"} · Signed in{" "}
            {new Date(s.started).toLocaleString()}
            {s.last_seen
              ? " · Updated " + new Date(s.last_seen).toLocaleString()
              : ""}
          </Label>
        ))}
        <Label muted>
          Signing out elsewhere stops future refreshes. Existing tokens may
          remain valid until expiry.
        </Label>
        <Action
          label="Sign out other devices"
          onPress={async () => {
            const { error } = await db.auth.signOut({ scope: "others" });
            if (error) throw error;
            sessions.refresh();
          }}
        />
      </Panel>
      <Panel>
        <Label title>Connected accounts</Label>
        {session?.user.identities?.map((identity) => (
          <Label key={identity.identity_id}>
            {identity.provider} ·{" "}
            {identity.last_sign_in_at
              ? new Date(identity.last_sign_in_at).toLocaleDateString()
              : "Linked"}
          </Label>
        ))}
        <MenuRow
          label="Privacy and account deletion"
          icon="lock-closed-outline"
          onPress={() => router.push("/settings/privacy")}
        />
      </Panel>
    </Page>
  );
}
