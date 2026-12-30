import { router } from "expo-router";
import { useState } from "react";
import {
  Page,
  Label,
  Panel,
  Action,
  MenuRow,
  useRows,
} from "@/components/platform/ui";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
export default function Feed() {
  const id = useAuth().user!.id,
    [page, go] = useState(0);
  const { value, status } = useRows(
    async () => {
      const posts = await read(
        db
          .from("group_posts")
          .select("*")
          .eq("removed", false)
          .order("created_at", { ascending: false })
          .order("id")
          .range(page * 20, page * 20 + 20),
      );
      const groups = posts.length
        ? await read(
            db
              .from("study_groups")
              .select("id,title")
              .in("id", [...new Set(posts.map((p) => p.circle))]),
          )
        : [];
      return { posts, groups };
    },
    id + page,
    "group_posts",
  );
  return (
    <Page title="Group feed">
      <Action
        label="Choose a group to post"
        onPress={() => router.push("/groups")}
      />
      {status}
      {value && !value.posts.length && (
        <Label>Posts from groups you join will appear here.</Label>
      )}
      {value?.posts.slice(0, 20).map((p) => (
        <Panel key={p.id}>
          <MenuRow
            icon="chatbubbles-outline"
            label={
              value.groups.find((g) => g.id === p.circle)?.title ||
              "Study group"
            }
            hint={
              (p.author === id ? "You · " : "") +
              new Date(p.created_at).toLocaleString()
            }
            onPress={() =>
              router.push({ pathname: "/groups", params: { circle: p.circle } })
            }
          />
          <Label>{p.body}</Label>
          <Action
            quiet
            label="View discussion"
            onPress={() =>
              router.push({
                pathname: "/groups",
                params: { circle: p.circle, post: p.parent || p.id },
              })
            }
          />
        </Panel>
      ))}
      {value && value.posts.length > 20 && (
        <Action label="Older posts" onPress={() => go(page + 1)} />
      )}
      {page > 0 && (
        <Action quiet label="Newer posts" onPress={() => go(page - 1)} />
      )}
    </Page>
  );
}
