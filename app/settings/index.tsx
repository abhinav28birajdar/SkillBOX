import { router } from "expo-router";
import { Page, Panel, MenuRow, Label } from "@/components/platform/ui";
export default function Settings() {
  return (
    <Page title="Account settings">
      <Panel>
        <Label title>Account</Label>
        <MenuRow
          label="Personal information"
          icon="person-outline"
          onPress={() => router.push("/profile/edit")}
        />
        <MenuRow
          label="Sign-in and security"
          hint="Email, password, two-factor authentication and sessions"
          icon="shield-checkmark-outline"
          onPress={() => router.push("/settings/security")}
        />
        <MenuRow
          label="Privacy and deletion"
          icon="lock-closed-outline"
          onPress={() => router.push("/settings/privacy")}
        />
      </Panel>
      <Panel>
        <Label title>Preferences</Label>
        <MenuRow
          label="Learning plan and language"
          icon="book-outline"
          onPress={() => router.push("/settings/preferences")}
        />
        <MenuRow
          label="Notifications and reminders"
          icon="notifications-outline"
          onPress={() => router.push("/settings/notifications")}
        />
        <MenuRow
          label="Appearance and accessibility"
          icon="contrast-outline"
          onPress={() => router.push("/settings/appearance")}
        />
      </Panel>
      <Panel>
        <MenuRow
          label="Help center"
          icon="help-circle-outline"
          onPress={() => router.push("/help")}
        />
        <MenuRow
          label="About SkillBOX"
          icon="information-circle-outline"
          onPress={() => router.push("/settings/about")}
        />
      </Panel>
    </Page>
  );
}
