import { useState } from "react";
import { Page, Panel, Label, Field, Action, useRows } from "./ui";
import { db, read } from "@/lib/client";
export function Library({ kind }: { kind: "code" | "flashcard" | "goal" }) {
  const [title, name] = useState(""),
    [body, set] = useState(""),
    [selected, edit] = useState(""),
    [shown, reveal] = useState(""),
    [confirm, ask] = useState("");
  const { value, status, refresh } = useRows(
    () =>
      read(
        db
          .from("study_items")
          .select("*")
          .eq("kind", kind)
          .order("created_at", { ascending: false })
          .limit(100),
      ),
    kind,
  );
  function clear() {
    set("");
    name("");
    edit("");
  }
  return (
    <Page
      title={
        kind === "code"
          ? "Code notebook"
          : kind === "flashcard"
            ? "Flashcards"
            : "Learning goals"
      }
    >
      {status}
      {kind === "code" && (
        <Label>Save private code snippets here. Execution is disabled.</Label>
      )}
      <Panel>
        <Field
          label={kind === "flashcard" ? "Question" : "Title"}
          value={title}
          onChangeText={name}
        />
        <Field
          label={
            kind === "flashcard"
              ? "Answer"
              : kind === "code"
                ? "Source code"
                : "Study plan"
          }
          autoCorrect={false}
          multiline
          value={body}
          onChangeText={set}
        />
        <Action
          label={selected ? "Save changes" : "Add"}
          onPress={async () => {
            if (selected)
              await read(
                db
                  .from("study_items")
                  .update({ title, body })
                  .eq("id", selected)
                  .select()
                  .single(),
              );
            else
              await read(
                db
                  .from("study_items")
                  .insert({ kind, title, body })
                  .select()
                  .single(),
              );
            clear();
            refresh();
          }}
        />
        {!!selected && <Action quiet label="Cancel" onPress={clear} />}
      </Panel>
      {value?.length === 0 && <Label>Your library is empty.</Label>}
      {value?.map((i) => (
        <Panel key={i.id}>
          <Label title>{i.title}</Label>
          {kind === "flashcard" && (
            <Action
              quiet
              label={shown === i.id ? "Hide answer" : "Show answer"}
              onPress={() => reveal(shown === i.id ? "" : i.id)}
            />
          )}
          {(kind !== "flashcard" || shown === i.id) && <Label>{i.body}</Label>}
          <Action
            quiet
            label="Edit"
            onPress={() => {
              name(i.title);
              set(i.body);
              edit(i.id);
            }}
          />
          <Action
            quiet
            label={confirm === i.id ? "Confirm deletion" : "Delete"}
            onPress={async () => {
              if (confirm !== i.id) return ask(i.id);
              await read(
                db
                  .from("study_items")
                  .delete()
                  .eq("id", i.id)
                  .select()
                  .single(),
              );
              if (selected === i.id) clear();
              ask("");
              refresh();
            }}
          />
        </Panel>
      ))}
    </Page>
  );
}
