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
import { Mute } from "@/components/platform/Mute";
export default function Chat() {
  const { threadId: tid } = useLocalSearchParams<{ threadId: string }>(),
    { user } = useAuth();
  const [limit, more] = useState(40),
    [path, attach] = useState(""),
    [report, flag] = useState<number | null>(null),
    [reason, explain] = useState(""),
    [receipt, track] = useState("");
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
          .limit(limit + 1),
      );
      if (rows.length)
        await read(db.rpc("mark_read", { tid, mid: rows[0].id }));
      return {
        rows: rows.slice(0, limit).reverse(),
        more: rows.length > limit,
      };
    },
    tid + ":" + limit,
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
          onPress={() => more(limit + 40)}
        />
      )}
      {!!receipt && <Label>Report received · {receipt}</Label>}
      {value?.rows.length === 0 && <Label>Start the conversation.</Label>}
      {value?.rows.map((m) => (
        <Panel key={m.id}>
          <Label muted>
            {m.sender === user?.id ? "You" : "Course member"} ·{" "}
            {new Date(m.created_at).toLocaleString()}
          </Label>
          <Label>{m.body}</Label>
          <Attachment path={m.attachment} />
          {m.sender !== user?.id &&
            (report === m.id ? (
              <>
                <Field
                  label="Reason for reporting"
                  maxLength={1500}
                  value={reason}
                  onChangeText={explain}
                />
                <Action
                  disabled={reason.trim().length < 3}
                  label="Send report to moderators"
                  onPress={async () => {
                    const ticket = await read(
                      db
                        .from("tickets")
                        .insert({
                          category: "report",
                          body:
                            "Thread " +
                            tid +
                            " · message " +
                            m.id +
                            " · " +
                            reason,
                        })
                        .select("id")
                        .single(),
                    );
                    track(ticket.id);
                    flag(null);
                    explain("");
                  }}
                />
                <Action quiet label="Cancel" onPress={() => flag(null)} />
              </>
            ) : (
              <Action
                quiet
                label="Report"
                onPress={() => {
                  flag(m.id);
                  explain("");
                }}
              />
            ))}
        </Panel>
      ))}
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
            ? await read(db.rpc("send_file", { ...args, object_path: path }))
            : await read(db.rpc("send_message", args));
          if (!mid)
            throw Error("Message conflict. Check the thread before retrying.");
          if (nonce.current === token) {
            nonce.current = "";
            set("");
            attach("");
          }
          refresh();
        }}
      />
    </Page>
  );
}
