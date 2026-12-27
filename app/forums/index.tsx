import { Report } from "@/components/platform/Report";
import { useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Label,
  Field,
  Action,
  useRows,
} from "@/components/platform/ui";
export default function Forum() {
  const { course, topic } = useLocalSearchParams<{
    course?: string;
    topic?: string;
  }>();
  const [text, set] = useState(""),
    [page, go] = useState(0),
    token = useRef("");
  const { user } = useAuth();
  const { value, status, refresh } = useRows(
    async () => {
      if (!course) return;
      const query = db.from("posts").select("*").eq("course", course);
      const parent = topic
        ? await read(
            db
              .from("posts")
              .select("body,removed")
              .eq("course", course)
              .eq("id", topic)
              .is("parent", null)
              .single(),
          )
        : null;
      const rows = await read(
        (topic ? query.eq("parent", topic) : query.is("parent", null))
          .order("created_at", { ascending: false })
          .order("id")
          .range(page * 20, page * 20 + 20),
      );
      return { rows, parent };
    },
    [course, topic, page].join(":"),
    course ? "posts" : undefined,
    course ? "course=eq." + course : undefined,
  );
  if (!course)
    return (
      <Page title="Course discussions">
        <Action
          label="Select an enrolled course"
          onPress={() => router.push("/learning")}
        />
      </Page>
    );
  return (
    <Page title={topic ? "Replies" : "Course discussions"}>
      {status}
      {value?.parent && (
        <Panel>
          <Label title>{value.parent.body}</Label>
        </Panel>
      )}
      <Panel>
        <Field
          label={topic ? "Your reply" : "Start a discussion"}
          value={text}
          onChangeText={(v) => {
            set(v);
            token.current = "";
          }}
          multiline
        />
        <Action
          label="Post to course"
          disabled={!!value?.parent?.removed || !text.trim()}
          onPress={async () => {
            const nonce = (token.current ||= randomUUID());
            await read(
              db.rpc("post_message", {
                nonce,
                cid: course,
                content: text,
                ...(topic ? { reply_to: topic } : {}),
              }),
            );
            if (token.current === nonce) {
              set("");
              token.current = "";
            }
            go(0);
            refresh();
          }}
        />
      </Panel>
      {value?.rows.length === 0 && <Label>No posts yet.</Label>}
      {value?.rows.slice(0, 20).map((r) => (
        <Panel key={r.id}>
          <Label muted>
            {r.author === user?.id ? "You" : "Course member"} ·{" "}
            {new Date(r.created_at).toLocaleString()}
          </Label>
          <Label>{r.body}</Label>
          {!r.removed && r.author !== user?.id && (
            <Report area="forum" item={r.id} />
          )}
          {!topic && (
            <Action
              label="View replies"
              quiet
              onPress={() =>
                router.push({
                  pathname: "/forums",
                  params: { course, topic: r.id },
                })
              }
            />
          )}
        </Panel>
      ))}
      {page > 0 && <Action label="Newer" onPress={() => go(page - 1)} />}
      {value && value.rows.length > 20 && (
        <Action label="Older" onPress={() => go(page + 1)} />
      )}
    </Page>
  );
}
