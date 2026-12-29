import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { Image } from "react-native";
import { db, read } from "@/lib/client";
import { Page, Panel, Label, Action, useRows } from "@/components/platform/ui";
export default function PublicProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const owner = useAuth().user!.id;
  const { value, status, refresh } = useRows(async () => {
    const [profile] = await read(db.rpc("person", { person_id: id }));
    const photo = profile?.avatar
      ? await db.storage.from("avatars").createSignedUrl(profile.avatar, 300)
      : null;
    const courses = await read(
      db
        .from("courses")
        .select("title,id")
        .eq("teacher", id)
        .eq("status", "published")
        .order("created_at", { ascending: false }),
    );
    const following =
      profile && owner !== id
        ? await read(
            db
              .from("connections")
              .select("member")
              .eq("member", id)
              .eq("follower", owner)
              .maybeSingle(),
          )
        : null;
    return { profile, url: photo?.data?.signedUrl, courses, following };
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
          {owner !== id && (
            <Action
              label={value?.following ? "Unfollow" : "Follow"}
              onPress={async () => {
                if (value?.following)
                  await read(
                    db
                      .from("connections")
                      .delete()
                      .eq("member", id)
                      .eq("follower", owner)
                      .select()
                      .single(),
                  );
                else await read(db.from("connections").insert({ member: id }));
                refresh();
              }}
            />
          )}
        </Panel>
      ) : (
        value && <Label>This profile is private or unavailable.</Label>
      )}
      {value?.courses.map((course) => (
        <Action
          key={course.id}
          label={course.title}
          onPress={() =>
            router.push({
              pathname: "/courses/[id]",
              params: { id: course.id },
            })
          }
        />
      ))}
      {id !== owner && (
        <Action
          quiet
          label="Report user"
          onPress={() =>
            router.push({
              pathname: "/support",
              params: { subject: "User " + id },
            })
          }
        />
      )}
    </Page>
  );
}
