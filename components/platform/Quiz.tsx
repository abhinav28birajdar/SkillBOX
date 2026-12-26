import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, useRows } from "./ui";
export function Quiz({
  lesson,
  choices,
  refresh,
  remaining,
}: {
  lesson: string;
  choices: string[];
  refresh: () => void;
  remaining: number;
}) {
  const student = useAuth().user!.id;
  const {
    value,
    status,
    refresh: reload,
  } = useRows(
    () =>
      read(db.from("quiz_drafts").select().eq("lesson", lesson).maybeSingle()),
    student + lesson,
  );
  const [busy, lock] = useState(false),
    [submitted, finish] = useState(false);
  async function save(choice: number | null, flagged: boolean) {
    lock(true);
    try {
      await read(
        db
          .from("quiz_drafts")
          .upsert({ lesson, student, choice, flagged })
          .select()
          .single(),
      );
      reload();
    } finally {
      lock(false);
    }
  }
  return (
    <>
      {status}
      <Label>
        Untimed · {remaining} attempts remaining. Choose one answer and submit
        to score it.
      </Label>
      {value !== undefined && (
        <>
          {choices.map((choice, i) => (
            <Action
              key={i}
              label={(value?.choice === i + 1 ? "✓ " : "") + choice}
              quiet={value?.choice !== i + 1}
              disabled={busy || submitted || remaining === 0}
              onPress={() => save(i + 1, value?.flagged || false)}
            />
          ))}
          {remaining > 0 && (
            <>
              <Action
                quiet
                disabled={busy || submitted}
                label={value?.flagged ? "Clear review flag" : "Flag for review"}
                onPress={() => save(value?.choice ?? null, !value?.flagged)}
              />
              {value && (
                <Label muted>
                  Draft saved{value.flagged ? " · flagged for review" : ""}
                </Label>
              )}
              <Action
                label="Submit answer"
                disabled={!value?.choice || busy || submitted}
                onPress={async () => {
                  if (!value?.choice) return;
                  lock(true);
                  try {
                    await read(
                      db.rpc("answer_quiz", {
                        lid: lesson,
                        selection: value.choice,
                      }),
                    );
                    finish(true);
                    refresh();
                  } finally {
                    lock(false);
                  }
                }}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
