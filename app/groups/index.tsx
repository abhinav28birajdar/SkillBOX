import { Report } from "@/components/platform/Report";
import { useState, useRef } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
} from "@/components/platform/ui";
import { randomUUID } from "expo-crypto";
export default function Groups() {
  const { course, circle } = useLocalSearchParams<{
      course?: string;
      circle?: string;
    }>(),
    id = useAuth().user!.id;
  const [text, set] = useState(""),
    nonce = useRef("");
  const { value, status, refresh } = useRows(
    async () => {
      const groups = await read(
        course
          ? db.from("study_groups").select().eq("course", course)
          : db.from("study_groups").select(),
      );
      const joined = await read(db.from("group_members").select("circle"));
      const posts = circle
        ? await read(
            db
              .from("group_posts")
              .select()
              .eq("circle", circle)
              .order("created_at", { ascending: false })
              .limit(60),
          )
        : [];
      return { groups, joined, posts };
    },
    [id, course, circle].join("/"),
    circle ? "group_posts" : undefined,
    circle ? "circle=eq." + circle : undefined,
  );
  if (circle)
    return (
      <Page
        title={
          value?.groups.find((g) => g.id === circle)?.title || "Study group"
        }
      >
        {status}
        {value?.joined.some((j) => j.circle === circle) ? (
          <>
            <Panel>
              <Field
                label="Message"
                value={text}
                multiline
                maxLength={4000}
                onChangeText={(s) => {
                  set(s);
                  nonce.current = "";
                }}
              />
              <Action
                label="Post"
                disabled={!text.trim()}
                onPress={async () => {
                  const body = text.trim(),
                    postId = (nonce.current ||= randomUUID());
                  const { error } = await db
                    .from("group_posts")
                    .insert({ circle, body, id: postId });
                  if (error) {
                    if (error.code !== "23505") throw Error(error.message);
                    await read(
                      db
                        .from("group_posts")
                        .select("id")
                        .eq("id", postId)
                        .eq("circle", circle)
                        .eq("author", id)
                        .single(),
                    );
                  }
                  if (nonce.current === postId) {
                    set("");
                    nonce.current = "";
                  }
                  refresh();
                }}
              />
              <Action
                quiet
                label="Leave group"
                onPress={async () => {
                  await read(
                    db
                      .from("group_members")
                      .delete()
                      .eq("circle", circle)
                      .select()
                      .single(),
                  );
                  router.replace("/groups");
                }}
              />
            </Panel>
            {!value.posts.length && <Label>Write the first message.</Label>}
            {value.posts.map((p) => (
              <Panel key={p.id}>
                <Label muted>
                  {p.author === id ? "You" : "Member " + p.author.slice(0, 6)} ·{" "}
                  {new Date(p.created_at).toLocaleString()}
                </Label>
                <Label>{p.body}</Label>
                {!p.removed && p.author !== id && (
                  <Report area="group" item={p.id} />
                )}
              </Panel>
            ))}
          </>
        ) : (
          value && <Label>Join this group to read messages.</Label>
        )}
      </Page>
    );
  return (
    <Page title="Study groups">
      {status}
      {course ? (
        <Panel>
          <Field
            label="Group name"
            value={text}
            onChangeText={set}
            maxLength={80}
          />
          <Action
            disabled={text.trim().length < 3}
            label="Create group"
            onPress={async () => {
              await read(
                db.from("study_groups").insert({ course, title: text.trim() }),
              );
              set("");
              refresh();
            }}
          />
        </Panel>
      ) : (
        <Label>Create groups from a course you teach or attend.</Label>
      )}
      {value?.groups.length === 0 && <Label>No groups yet.</Label>}
      {value?.groups.map((g) => (
        <Panel key={g.id}>
          <Label title>{g.title}</Label>
          {value.joined.some((j) => j.circle === g.id) ? (
            <Action
              label="Open"
              onPress={() =>
                router.push({ pathname: "/groups", params: { circle: g.id } })
              }
            />
          ) : (
            <Action
              label="Join"
              onPress={async () => {
                await read(db.from("group_members").insert({ circle: g.id }));
                refresh();
              }}
            />
          )}
        </Panel>
      ))}
    </Page>
  );
}
