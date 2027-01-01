import { SwitchMode } from "@/components/platform/Workspace";
import { router, usePathname } from "expo-router";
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
  const { user, session, signOut, saveProfile, checkAccess } = useAuth();
  const editing = usePathname() === "/profile/edit";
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
    if (
      body.byteLength > 2000000 ||
      (file.mimeType && !["image/jpeg", "image/png"].includes(file.mimeType))
    )
      throw Error("Select a JPEG or PNG smaller than 2 MB.");
    await read(
      db.storage
        .from("avatars")
        .upload(path, body, { contentType: file.mimeType || "image/jpeg" }),
    );
    if (form.avatar && form.avatar !== user?.avatar)
      await db.storage.from("avatars").remove([form.avatar]);
    set({ ...form, avatar: path });
  }
  if (!user?.username || editing)
    return (
      <Page
        title={editing ? "Edit profile" : "Set up your profile"}
        back={editing}
      >
        {status}
        {!editing && (
          <Label muted>
            {business
              ? "Coach setup · Save your profile, then submit your teaching experience for review."
              : "Learner setup · Choose a username, then personalize your learning."}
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
              multiline={k === "bio" || k === "goals"}
              maxLength={k === "username" ? 32 : k === "name" ? 100 : 1200}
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
              await saveProfile(form);
              if (user?.avatar && user.avatar !== form.avatar)
                await read(db.storage.from("avatars").remove([user.avatar]));
              router.replace(
                user?.username
                  ? "/account"
                  : business
                    ? "/account"
                    : "/settings/preferences",
              );
            }}
          />
        </Panel>
      </Page>
    );
  return (
    <Page guide title="Your profile" back={false}>
      {status}
      <Panel>
        {value?.photo && (
          <Image
            accessibilityLabel="Profile picture"
            source={{ uri: value.photo }}
            style={{ width: 76, height: 76, borderRadius: 38 }}
          />
        )}
        <Label title>{user.name}</Label>
        <Label muted>
          {user.role === "teacher"
            ? "Coach"
            : business
              ? "Coach applicant"
              : "Learner"}{" "}
          · @{user.username}
        </Label>
        {!!user.bio && <Label>{user.bio}</Label>}
        {!!user.skills && <Label muted>Skills · {user.skills}</Label>}
        <MenuRow
          icon="create-outline"
          label="Edit profile"
          hint="Personal details, skills and photo"
          onPress={() => router.push("/profile/edit")}
        />
        <MenuRow
          icon="settings-outline"
          label="Settings and security"
          onPress={() => router.push("/settings")}
        />
        <MenuRow
          icon="eye-outline"
          label="Public profile preview"
          onPress={() =>
            router.push({ pathname: "/profile/[id]", params: { id: user.id } })
          }
        />
      </Panel>
      <Panel>
        <Label title>My learning</Label>
        <MenuRow
          icon="options-outline"
          label="Learning preferences"
          onPress={() => router.push("/settings/preferences")}
        />
        <MenuRow
          icon="stats-chart-outline"
          label="Learning statistics"
          onPress={() => router.push("/progress")}
        />
        <MenuRow
          icon="ribbon-outline"
          label="Achievements"
          onPress={() => router.push("/achievements")}
        />
        <MenuRow
          icon="people-outline"
          label="Connections"
          onPress={() => router.push("/connections")}
        />
      </Panel>
      {user.role === "teacher" && <SwitchMode />}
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
