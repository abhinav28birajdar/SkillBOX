import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/client";
import { Action, Field, Label, Panel } from "./ui";
import { clearLocal } from "./alerts";
import { purge } from "./cache";
export function Erase() {
  const { session, signOut } = useAuth();
  const [open, show] = useState(false),
    [word, confirm] = useState(""),
    [password, set] = useState(""),
    [busy, lock] = useState(false);
  if (process.env.EXPO_PUBLIC_ENABLE_ERASURE !== "true" || !session?.user.email)
    return null;
  if (!open)
    return (
      <Action
        quiet
        label="Permanently delete learner account"
        onPress={() => show(true)}
      />
    );
  return (
    <Panel>
      <Label title>Permanent deletion</Label>
      <Label>
        This removes your sign-in, profile, awards, certificates, notes,
        messages you sent, submissions, bookings and files. Course replies by
        others remain. Security audit records and backups follow the retention
        policy. Shared courses, group ownership and open content reviews require
        support. Once started, deletion may lock your account until cleanup
        finishes.
      </Label>
      <Field
        label="Current password"
        secureTextEntry
        autoComplete="current-password"
        value={password}
        onChangeText={set}
        editable={!busy}
      />
      <Field
        label="Type DELETE to confirm"
        value={word}
        onChangeText={confirm}
        editable={!busy}
      />
      <Action
        label="Confirm permanent deletion"
        disabled={busy || word !== "DELETE" || !password}
        onPress={async () => {
          const owner = session.user.id;
          const proof = createClient(
            process.env.EXPO_PUBLIC_SUPABASE_URL!,
            process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
            {
              auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false,
                storageKey: "erase-proof",
              },
            },
          );
          lock(true);
          try {
            const { data, error } = await proof.auth.signInWithPassword({
              email: session.user.email!,
              password,
            });
            set("");
            if (error || !data.session || data.user?.id !== owner)
              throw Error("Password confirmation failed.");
            const current = (await db.auth.getSession()).data.session;
            if (current?.user.id !== owner) throw Error("Account changed.");
            const response = await db.functions.invoke("delete-account", {
              headers: { Authorization: "Bearer " + current.access_token },
              body: { proof: data.session.access_token, confirmation: word },
            });
            if (response.error || response.data?.result !== "deleted")
              throw Error(
                "Deletion was not confirmed. Retry or contact support for review.",
              );
            const cleanup = await Promise.allSettled([
              purge(owner),
              clearLocal(owner),
            ]);
            if ((await db.auth.getSession()).data.session?.user.id === owner)
              await signOut();
            if (cleanup.some((r) => r.status === "rejected"))
              throw Error(
                "Account deleted. Clear device app data to remove remaining files.",
              );
          } finally {
            set("");
            confirm("");
            lock(false);
            await proof.auth.signOut({ scope: "local" }).catch(() => undefined);
          }
        }}
      />
      <Action
        label="Cancel"
        quiet
        disabled={busy}
        onPress={() => {
          set("");
          confirm("");
          show(false);
        }}
      />
    </Panel>
  );
}
