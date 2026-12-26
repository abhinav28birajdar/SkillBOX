import { useState } from "react";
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
  const [body, set] = useState(""),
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
        <Field label="Message" value={body} onChangeText={set} multiline />
        {["support", "feedback", "report"].map((category) => (
          <Action
            key={category}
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
