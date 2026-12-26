import { useLocalSearchParams } from "expo-router";
import { Image } from "react-native";
import { db, read } from "@/lib/client";
import { Page, Panel, Label, useRows } from "@/components/platform/ui";
export default function PublicProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value, status } = useRows(async () => {
    const [profile] = await read(db.rpc("person", { person_id: id }));
    const photo = profile?.avatar
      ? await db.storage.from("avatars").createSignedUrl(profile.avatar, 300)
      : null;
    return { profile, url: photo?.data?.signedUrl };
  }, id);
  const p = value?.profile;
  return (
    <Page title="Public profile">
      {status}
      {p ? (
        <Panel>
          {value?.url && (
            <Image
              accessibilityLabel="Profile photo"
              source={{ uri: value.url }}
              style={{ width: 96, height: 96, borderRadius: 48 }}
            />
          )}
          <Label title>{p.name}</Label>
          <Label muted>@{p.username}</Label>
          <Label>{p.bio}</Label>
          <Label>{p.skills}</Label>
        </Panel>
      ) : (
        value && <Label>This profile is private or unavailable.</Label>
      )}
    </Page>
  );
}
