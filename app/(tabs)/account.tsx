import { router } from "expo-router";
import { useState } from "react";
import * as Picker from "expo-image-picker";
import { randomUUID } from "expo-crypto";
import { Image } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Action,
  Field,
  Label,
  useRows,
  MenuRow,
} from "@/components/platform/ui";
export default function Account() {
  const { user, session, signOut, refresh, checkAccess } = useAuth();
  const business =
    session?.user.user_metadata?.account_kind === "business" ||
    user?.role === "teacher";
  const [form, set] = useState(() => {
    const {
      name,
      username,
      bio,
      skills,
      interests,
      goals,
      level,

      avatar,
    } = user!;
    return {
      name,
      username,
      bio,
      skills,
      interests,
      goals,
      level,

      avatar,
    };
  });
  const [statement, write] = useState("");
  const {
    value,
    status,
    refresh: reload,
  } = useRows(
    async () => ({
      application: await read(
        db
          .from("applications")
          .select("*")
          .eq("student", user!.id)
          .maybeSingle(),
      ),
      photo: form.avatar
        ? (
            await read(
              db.storage.from("avatars").createSignedUrl(form.avatar, 600),
            )
          ).signedUrl
        : null,
    }),
    user!.id + form.avatar,
  );
  async function photo(camera: boolean) {
    if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
      throw Error("Enable camera access in Settings.");
    const result = await (
      camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
    )({ allowsEditing: true, aspect: [1, 1], quality: 0.65 });
    if (result.canceled) return;
    const file = result.assets[0],
      path = user!.id + "/" + randomUUID();
    const body = await (await fetch(file.uri)).arrayBuffer();
    if (body.byteLength > 2000000)
      throw Error("Select a JPEG or PNG smaller than 2 MB.");
    await read(
      db.storage
        .from("avatars")
        .upload(path, body, { contentType: file.mimeType || "image/jpeg" }),
    );
    set({ ...form, avatar: path });
  }
  return (
    <Page
      title={user?.username ? "Your profile" : "Set up your profile"}
      back={false}
    >
      {status}
      {user?.username ? (
        <Panel>
          <Label title>{user.name}</Label>
          <Label muted>
            {business ? "Business" : "Customer"} · @{user.username}
          </Label>
          <MenuRow
            icon="settings-outline"
            label="Settings and security"
            onPress={() => router.push("/settings")}
          />
          <MenuRow
            icon="options-outline"
            label="Learning preferences"
            onPress={() => router.push("/settings/preferences")}
          />
          <MenuRow
            icon="eye-outline"
            label="Public profile preview"
            onPress={() =>
              router.push({
                pathname: "/profile/[id]",
                params: { id: user.id },
              })
            }
          />
          <MenuRow
            icon="people-outline"
            label="Connections"
            onPress={() => router.push("/connections")}
          />
        </Panel>
      ) : (
        <Label muted>
          {business
            ? "Business setup · Save your profile, then submit your teaching experience for review."
            : "Customer setup · Choose a username, then personalize your learning."}
        </Label>
      )}
      <Panel>
        <Label title>Personal information</Label>
        {value?.photo && (
          <Image
            source={{ uri: value.photo }}
            style={{ width: 96, height: 96, borderRadius: 48 }}
          />
        )}
        <Action quiet label="Choose photo" onPress={() => photo(false)} />
        <Action quiet label="Take photo" onPress={() => photo(true)} />
        {form.avatar && (
          <Action
            quiet
            label="Remove photo"
            onPress={() => set({ ...form, avatar: null })}
          />
        )}
        {(
          [
            "name",
            "username",
            "bio",
            "skills",
            "interests",
            "goals",
            "level",
          ] as const
        ).map((k) => (
          <Field
            key={k}
            label={k[0].toUpperCase() + k.slice(1)}
            value={form[k] || ""}
            onChangeText={(v) => set({ ...form, [k]: v })}
          />
        ))}

        <Action
          label="Save profile"
          onPress={async () => {
            if (
              !form.name.trim() ||
              !/^[a-z0-9_]{3,32}$/.test(form.username || "")
            )
              throw Error(
                "Enter a name and a 3–32 character username using lowercase letters, digits or underscores.",
              );
            await read(
              db
                .from("profiles")
                .update(form)
                .eq("id", user!.id)
                .select()
                .single(),
            );
            if (user?.avatar && user.avatar !== form.avatar)
              await read(db.storage.from("avatars").remove([user.avatar]));
            refresh();
            router.replace(
              user?.username
                ? "/home"
                : business
                  ? "/account"
                  : "/settings/preferences",
            );
          }}
        />
      </Panel>
      {user?.role === "student" && (
        <Panel>
          <Label title>Teach on SkillBOX</Label>
          {value?.application ? (
            <>
              <Label>
                {value.application.status} {value.application.reason}
              </Label>
              <Action
                quiet
                label="Check application status"
                onPress={async () => {
                  await checkAccess();
                  reload();
                }}
              />
            </>
          ) : (
            <>
              <Field
                label="Describe your teaching experience"
                value={statement}
                maxLength={2000}
                onChangeText={write}
                multiline
              />
              <Action
                label="Apply"
                onPress={async () => {
                  if (statement.trim().length < 10)
                    throw Error(
                      "Describe your teaching experience in at least 10 characters.",
                    );
                  await read(
                    db
                      .from("applications")
                      .insert({ statement: statement.trim() }),
                  );
                  reload();
                }}
              />
            </>
          )}
        </Panel>
      )}
      {user?.role === "teacher" && (
        <Action
          label="Instructor dashboard"
          onPress={() => router.push("/instructor/dashboard")}
        />
      )}
      {user?.role === "admin" && (
        <Action
          label="Review applications"
          onPress={() => router.push("/admin/dashboard")}
        />
      )}
      <Action
        quiet
        label="Certificates"
        onPress={() => router.push("/certificates")}
      />
      <Action
        quiet
        label="About SkillBOX"
        onPress={() => router.push("/settings/about")}
      />
      <Panel>
        <Label title>Preferences</Label>
        <Action
          quiet
          label="Appearance and accessibility"
          onPress={() => router.push("/settings/appearance")}
        />
        <Action
          quiet
          label="Privacy"
          onPress={() => router.push("/settings/privacy")}
        />
        <Action
          quiet
          label="Inbox and reminders"
          onPress={() => router.push("/settings/notifications")}
        />
        <Action
          quiet
          label="Invite a friend"
          onPress={() => router.push("/referral")}
        />
        <Action
          quiet
          label="Study groups"
          onPress={() => router.push("/groups")}
        />
        <Action
          quiet
          label="Free courses"
          onPress={() => router.push("/marketplace")}
        />
        <Action
          quiet
          label="Saved lessons"
          onPress={() => router.push("/downloads")}
        />
        {user?.role === "admin" && (
          <Action
            quiet
            label="Platform settings"
            onPress={() => router.push("/admin/settings")}
          />
        )}
      </Panel>
      <Action quiet label="Support" onPress={() => router.push("/support")} />
      <Action quiet label="Sign out" onPress={signOut} />
    </Page>
  );
}
