import { router } from "expo-router";
import { Page, Panel, MenuRow, Label } from "@/components/platform/ui";
import { Artwork } from "@/components/platform/Artwork";
export default function Community() {
  return (
    <Page title="Community" hero={<Artwork scene={1} compact />}>
      <Panel>
        <Label title>Learn together</Label>
        <MenuRow
          icon="megaphone-outline"
          label="Announcements"
          onPress={() => router.push("/announcements")}
        />
        <MenuRow
          icon="newspaper-outline"
          label="Group feed"
          onPress={() => router.push("/feed")}
        />
        <MenuRow
          label="Group discussions"
          hint="Join study groups, read updates and publish posts"
          icon="chatbubbles-outline"
          onPress={() => router.push("/groups")}
        />
        <MenuRow
          label="Class events"
          icon="calendar-outline"
          onPress={() => router.push("/classes")}
        />
        <MenuRow
          label="Connections"
          icon="people-outline"
          onPress={() => router.push("/connections")}
        />
        <MenuRow
          label="Leaderboard"
          icon="podium-outline"
          onPress={() => router.push("/leaderboard")}
        />
        <MenuRow
          label="Instructors"
          icon="school-outline"
          onPress={() => router.push("/creators")}
        />
        <MenuRow
          label="Messages"
          icon="mail-outline"
          onPress={() => router.push("/inbox")}
        />
      </Panel>
    </Page>
  );
}
