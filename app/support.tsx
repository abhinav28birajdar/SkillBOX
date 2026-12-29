import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Field,
  Label,
  Action,
  useRows,
} from "@/components/platform/ui";
export default function Support() {
  const { subject } = useLocalSearchParams<{ subject?: string }>();
  const [body, set] = useState(
      typeof subject === "string" &&
        /^(User|Course) [a-f0-9-]{36}$/i.test(subject)
        ? subject + "\n"
        : "",
    ),
    id = useAuth().user!.id;
  const { value, status, refresh } = useRows(
    () =>
      read(
        db
          .from("tickets")
          .select("*")
          .eq("author", id)
          .order("created_at", { ascending: false }),
      ),
    id,
  );
  return (
    <Page title="Support">
      {status}
      <Panel>
        <Label title>Common questions</Label>
        <Label>
          Missing an email? Check spam, confirm the address and open the newest
          link on the device that requested it.
        </Label>
        <Label>
          Missing a certificate? Complete every lesson and check that your
          assignments have passing grades.
        </Label>
        <Label>
          To report a message, include the course and approximate time. Never
          send passwords or verification codes.
        </Label>
      </Panel>
      <Panel>
        <Field
          maxLength={2000}
          label="Message"
          value={body}
          onChangeText={set}
          multiline
        />
        {["support", "feedback", "report"].map((category) => (
          <Action
            key={category}
            disabled={body.trim().length < 3}
            label={"Submit " + category}
            onPress={async () => {
              await read(
                db.from("tickets").insert({ category, body }).select().single(),
              );
              set("");
              refresh();
            }}
          />
        ))}
      </Panel>
      {value?.map((t) => (
        <Panel key={t.id}>
          <Label>
            {t.category} · {t.status}
          </Label>
          <Label>{t.body}</Label>
          <Label muted>{t.id}</Label>
        </Panel>
      ))}
    </Page>
  );
}
