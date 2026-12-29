import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Label,
  Action,
  MenuRow,
  useRows,
} from "@/components/platform/ui";
import { db, read } from "@/lib/client";
export default function Connections() {
  const owner = useAuth().user!.id,
    [incoming, switchTab] = useState(false),
    [page, go] = useState(0);
  const { value, status, refresh } = useRows(
    async () => {
      const links = await read(
        db
          .from("connections")
          .select("*")
          .eq(incoming ? "member" : "follower", owner)
          .order("joined_at", { ascending: false })
          .range(page * 12, page * 12 + 12),
      );
      const list = await Promise.all(
        links
          .slice(0, 12)
          .map(async (link) => ({
            link,
            person: (
              await read(
                db.rpc("person", {
                  person_id: incoming ? link.follower : link.member,
                }),
              )
            )[0],
          })),
      );
      return { list, more: links.length > 12 };
    },
    owner + incoming + page,
  );
  return (
    <Page title={incoming ? "Followers" : "Following"}>
      <Action
        quiet
        label={incoming ? "See who I follow" : "See my followers"}
        onPress={() => {
          switchTab(!incoming);
          go(0);
        }}
      />
      {status}
      {value?.list.length === 0 && <Label>No connections here yet.</Label>}
      {value?.list.map(({ link, person }) => (
        <Panel key={link.follower + link.member}>
          {person ? (
            <MenuRow
              label={person.name || person.username || "Member"}
              icon="person-outline"
              onPress={() =>
                router.push({
                  pathname: "/profile/[id]",
                  params: { id: person.id },
                })
              }
            />
          ) : (
            <Label>Private profile</Label>
          )}
          <Action
            quiet
            label={incoming ? "Remove follower" : "Unfollow"}
            onPress={async () => {
              await read(
                db
                  .from("connections")
                  .delete()
                  .eq("member", link.member)
                  .eq("follower", link.follower)
                  .select()
                  .single(),
              );
              refresh();
            }}
          />
        </Panel>
      ))}
      {page > 0 && <Action label="Previous" onPress={() => go(page - 1)} />}
      {value?.more && <Action label="Next" onPress={() => go(page + 1)} />}
      <Action
        label="Find instructors"
        onPress={() => router.push("/creators")}
      />
    </Page>
  );
}
