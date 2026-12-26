import { useState, useRef } from "react";
import { useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Action,
  Field,
  Label,
  useRows,
} from "@/components/platform/ui";
import { Mute } from "@/components/platform/Mute";
export default function Chat() {
  const { threadId: tid } = useLocalSearchParams<{ threadId: string }>(),
    { user } = useAuth();
  const [text, set] = useState(""),
    nonce = useRef("");
  const { value, status, refresh } = useRows(
    async () => {
      await read(db.from("threads").select("id").eq("id", tid).single());
      const rows = await read(
        db
          .from("messages")
          .select("*")
          .eq("thread", tid)
          .order("id", { ascending: false })
          .limit(60),
      );
      if (rows.length)
        await read(db.rpc("mark_read", { tid, mid: rows[0].id }));
      return rows.reverse();
    },
    tid,
    "messages",
    "thread=eq." + tid,
  );
  return (
    <Page title="Conversation">
      <Mute thread={tid} />
      {status}
      {value?.length === 0 && <Label>Start the conversation.</Label>}
      {value?.map((m) => (
        <Panel key={m.id}>
          <Label muted>
            {m.sender === user?.id ? "You" : "Course member"} ·{" "}
            {new Date(m.created_at).toLocaleString()}
          </Label>
          <Label>{m.body}</Label>
        </Panel>
      ))}
      <Field
        label="Message"
        value={text}
        onChangeText={(s) => {
          nonce.current = "";
          set(s);
        }}
        multiline
      />
      <Action
        label="Send"
        disabled={!value || !text.trim()}
        onPress={async () => {
          const token = (nonce.current ||= randomUUID());
          await read(
            db.rpc("send_message", { tid, nonce: token, content: text.trim() }),
          );
          if (nonce.current === token) {
            nonce.current = "";
            set("");
          }
          refresh();
        }}
      />
    </Page>
  );
}
