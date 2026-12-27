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
import { Attachment, Attach } from "@/components/platform/Attachment";
import { Report } from "@/components/platform/Report";
import { Mute } from "@/components/platform/Mute";
export default function Chat() {
  const { threadId: tid } = useLocalSearchParams<{ threadId: string }>(),
    { user } = useAuth();
  const [pages, move] = useState<number[]>([]),
    [path, attach] = useState("");
  const before = pages[pages.length - 1];
  const [text, set] = useState(""),
    nonce = useRef("");
  const { value, status, refresh } = useRows(
    async () => {
      const thread = await read(
        db.from("threads").select("id,student").eq("id", tid).single(),
      );
      const query = db
        .from("messages")
        .select("*")
        .eq("thread", tid)
        .order("id", { ascending: false })
        .limit(41);
      const rows = await read(before ? query.lt("id", before) : query);
      if (rows.length && !before)
        await read(db.rpc("mark_read", { tid, mid: rows[0].id }));
      return {
        rows: rows.slice(0, 40).reverse(),
        closed: !thread.student,
        more: rows.length > 40,
      };
    },
    tid + ":" + before,
    "messages",
    "thread=eq." + tid,
  );
  return (
    <Page title="Conversation">
      <Mute thread={tid} />
      {status}
      {value?.more && (
        <Action
          quiet
          label="Earlier messages"
          onPress={() => move([...pages, value.rows[0].id])}
        />
      )}
      {before && (
        <>
          <Action
            quiet
            label="Newer messages"
            onPress={() => move(pages.slice(0, -1))}
          />
          <Action label="Latest messages" onPress={() => move([])} />
        </>
      )}
      {value?.rows.length === 0 && <Label>Start the conversation.</Label>}
      {value?.rows.map((m) => (
        <Panel key={m.id}>
          <Label muted>
            {m.sender === user?.id ? "You" : "Course member"} ·{" "}
            {new Date(m.created_at).toLocaleString()}
          </Label>
          <Label>{m.body}</Label>
          {!m.removed && <Attachment path={m.attachment} />}
          {!m.removed && m.sender !== user?.id && (
            <Report area="message" item={m.report_id} />
          )}
        </Panel>
      ))}
      {value?.closed ? (
        <Label>This conversation is closed.</Label>
      ) : (
        !before && (
          <>
            <Attach
              key={tid}
              target={tid}
              path={path}
              select={(p) => {
                nonce.current = "";
                attach(p);
              }}
            />
            <Field
              maxLength={4000}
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
              disabled={!value || (!text.trim() && !path)}
              onPress={async () => {
                const token = (nonce.current ||= randomUUID());
                const args = {
                  tid,
                  nonce: token,
                  content: text.trim() || "Attachment",
                };
                const mid = path
                  ? await read(
                      db.rpc("send_file", { ...args, object_path: path }),
                    )
                  : await read(db.rpc("send_message", args));
                if (!mid)
                  throw Error(
                    "Message conflict. Check the thread before retrying.",
                  );
                if (nonce.current === token) {
                  nonce.current = "";
                  set("");
                  attach("");
                }
                refresh();
              }}
            />
          </>
        )
      )}
    </Page>
  );
}
