import { useState, useRef } from "react";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  Panel,
  Label,
  Action,
  Field,
  MenuRow,
  useRows,
} from "@/components/platform/ui";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { eventId } from "@/components/platform/history";

export default function Updates() {
  const params = useLocalSearchParams<{ course?: string; item?: string }>(),
    course = eventId(params.course),
    item = eventId(params.item),
    { user } = useAuth(),
    [message, set] = useState(""),
    [page, go] = useState(0),
    nonce = useRef("");
  const { value, status, refresh } = useRows(
    async () => {
      let query = db
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id");
      if (course) query = query.eq("course", course);
      if (item) query = query.eq("id", item);
      const rows = await read(query.range(page * 20, page * 20 + 20));
      const ids = [
        ...new Set([...rows.map((r) => r.course), ...(course ? [course] : [])]),
      ];
      const classes = ids.length
        ? await read(
            db.from("courses").select("id,title,teacher,status").in("id", ids),
          )
        : [];
      return {
        rows,
        classes,
        owned: classes.some(
          (c) =>
            c.id === course &&
            c.teacher === user!.id &&
            c.status === "published",
        ),
      };
    },
    JSON.stringify([course, item, user!.id, page]),
    "announcements",
    course ? "course=eq." + course : undefined,
  );
  return (
    <Page title="Announcements">
      {status}
      {value?.owned && !item && (
        <Panel>
          <Label title>Update your class</Label>
          <Label muted>
            Enrolled learners can see this post. Up to five updates per hour.
          </Label>
          <Field
            label="Announcement"
            multiline
            maxLength={2000}
            value={message}
            onChangeText={(v) => {
              set(v);
              nonce.current = "";
            }}
          />
          <Action
            label="Post announcement"
            disabled={!message.trim()}
            onPress={async () => {
              const id = (nonce.current ||= randomUUID()),
                body = message.trim();
              const { error } = await db
                .from("announcements")
                .insert({ course: course!, body, id });
              if (error) {
                if (error.code !== "23505") throw Error(error.message);
                await read(
                  db
                    .from("announcements")
                    .select("id")
                    .eq("id", id)
                    .eq("course", course!)
                    .eq("author", user!.id)
                    .eq("body", body)
                    .single(),
                );
              }
              if (nonce.current === id) {
                nonce.current = "";
                set("");
              }
              go(0);
              refresh();
            }}
          />
        </Panel>
      )}
      {value && !value.rows.length && (
        <Label>
          {item
            ? "This announcement is unavailable."
            : "No course announcements yet."}
        </Label>
      )}
      {value?.rows.slice(0, 20).map((r) => (
        <Panel key={r.id}>
          <MenuRow
            icon="megaphone-outline"
            label={
              value.classes.find((c) => c.id === r.course)?.title ||
              "View course"
            }
            hint={new Date(r.created_at).toLocaleString()}
            onPress={() =>
              router.push({
                pathname: "/courses/[id]",
                params: { id: r.course },
              })
            }
          />
          <Label>{r.body}</Label>
        </Panel>
      ))}
      {value && value.rows.length > 20 && (
        <Action quiet label="Older updates" onPress={() => go(page + 1)} />
      )}
      {page > 0 && (
        <Action quiet label="Newer updates" onPress={() => go(page - 1)} />
      )}
      {(item || course) && (
        <Action
          quiet
          label="All announcements"
          onPress={() => router.push("/announcements")}
        />
      )}
    </Page>
  );
}
