import { useState } from "react";
import { router } from "expo-router";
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
export default function Tutor() {
  const [query, set] = useState(""),
    [term, search] = useState(""),
    id = useAuth().user!.id;
  const { value, status } = useRows(async () => {
    if (!term) return [];
    const ids = await read(
      db.from("enrollments").select("course").eq("student", id),
    );
    if (!ids.length) return [];
    return read(
      db
        .from("lessons")
        .select("id,title,body")
        .in(
          "course",
          ids.map((i) => i.course),
        )
        .ilike("body", "%" + term.replace(/[\\%_]/g, "\\$&") + "%")
        .limit(12),
    );
  }, id + term);
  return (
    <Page title="Lesson help">
      <Panel>
        <Label>
          AI answers are unavailable. Search the text of your enrolled lessons
          for exact phrases.
        </Label>
        <Field label="Phrase" maxLength={90} value={query} onChangeText={set} />
        <Action
          label="Find passages"
          disabled={!query.trim()}
          onPress={() => search(query.trim())}
        />
      </Panel>
      {status}
      {!!term && value?.length === 0 && <Label>No matching passages.</Label>}
      {value?.map((l) => {
        const start = Math.max(
          0,
          l.body.toLowerCase().indexOf(term.toLowerCase()) - 65,
        );
        return (
          <Panel key={l.id}>
            <Label>{l.body.slice(start, start + 260)}</Label>
            <Action
              label={l.title}
              onPress={() =>
                router.push({
                  pathname: "/lessons/[id]/video",
                  params: { id: l.id },
                })
              }
            />
          </Panel>
        );
      })}
    </Page>
  );
}
