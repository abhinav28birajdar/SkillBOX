import { useEffect, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { db, read } from "@/lib/client";
import { Action, Field, Label, Panel, useRows } from "./ui";
import type { Row } from "@/types/skillbox";
const blank = () => ({ prompt: "", options: "", solution: "" });
export function AssessmentEditor({
  cid,
  section,
  heading,
  instructions,
  added,
  onEdit,
}: {
  cid: string;
  section: string;
  heading: string;
  instructions: string;
  added: () => void;
  onEdit: (edited: boolean) => void;
}) {
  const [minutes, set] = useState("0"),
    [items, update] = useState([blank()]),
    last = useRef({ key: "", nonce: "" });
  useEffect(() => {
    onEdit(
      minutes !== "0" ||
        items.length > 1 ||
        items.some((q) => !!(q.prompt || q.options || q.solution)),
    );
  }, [minutes, items, onEdit]);
  return (
    <>
      <Field
        label="Minutes allowed (0 for untimed)"
        keyboardType="number-pad"
        value={minutes}
        onChangeText={set}
      />
      <Label>Three attempts. All answers must be correct to pass.</Label>
      {items.map((item, index) => {
        const patch = (value: Partial<typeof item>) =>
          update((old) =>
            old.map((q, i) => (i === index ? { ...q, ...value } : q)),
          );
        return (
          <Panel key={index}>
            <Label title>Question {index + 1}</Label>
            <Field
              multiline
              label="Question"
              maxLength={2000}
              value={item.prompt}
              onChangeText={(prompt) => patch({ prompt })}
            />
            <Field
              label="Choices, one per line"
              multiline
              value={item.options}
              onChangeText={(options) => patch({ options })}
            />
            <Field
              label="Correct choice number (starts at 1)"
              keyboardType="number-pad"
              value={item.solution}
              onChangeText={(solution) => patch({ solution })}
            />
            {items.length > 1 && (
              <Action
                quiet
                label="Remove question"
                onPress={() => update(items.filter((_, i) => i !== index))}
              />
            )}
          </Panel>
        );
      })}
      {items.length < 30 && (
        <Action
          quiet
          label="Add question"
          onPress={() => update([...items, blank()])}
        />
      )}
      <Action
        label="Save quiz to draft"
        onPress={async () => {
          if (!section.trim() || !heading.trim() || !instructions.trim())
            throw Error("Enter module, title and instructions.");
          if (!/^\d+$/.test(minutes) || Number(minutes) > 180)
            throw Error("Use 0 to 180 minutes.");
          const questions = items.map(({ prompt, options, solution }, i) => {
            const choices = options
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean);
            if (
              !prompt.trim() ||
              choices.length < 2 ||
              choices.length > 8 ||
              !/^[1-8]$/.test(solution) ||
              Number(solution) > choices.length ||
              new Set(choices.map((c) => c.toLowerCase())).size !==
                choices.length
            )
              throw Error(
                "Check question " +
                  (i + 1) +
                  ". Use 2–8 distinct choices and a valid answer.",
              );
            return { prompt, choices, answer: Number(solution) };
          });
          const payload = {
            cid,
            section,
            heading,
            instructions,
            minutes: Number(minutes),
            items: JSON.stringify(questions),
          };
          const key = JSON.stringify(payload);
          if (key !== last.current.key)
            last.current = { key, nonce: randomUUID() };
          await read(
            db.rpc("create_assessment", {
              ...payload,
              nonce: last.current.nonce,
            }),
          );
          last.current = { key: "", nonce: "" };
          update([blank()]);
          set("0");
          added();
        }}
      />
    </>
  );
}

type Run = {
  id?: string;
  done?: boolean;
  revision: number;
  remaining: number | null;
  questions: { prompt: string; choices: string[] }[];
  selections: number[];
  flags: boolean[];
  until: number | null;
};
export function Assessment({
  lesson,
  attempts,
  refresh,
}: {
  lesson: Row<"lessons">;
  attempts: number;
  refresh: () => void;
}) {
  const [index, choose] = useState(0),
    [busy, lock] = useState(false),
    [now, tick] = useState(Date.now),
    [saved, change] = useState<Run>(),
    guard = useRef(false);
  async function call(
    operation: string,
    r?: Run,
    selection = 0,
    flagged = false,
  ) {
    const raw = await read(
      db.rpc("assessment", {
        lid: lesson.id,
        operation,
        run_id: r?.id || randomUUID(),
        expected: r?.revision ?? attempts,
        question: index + 1,
        selection,
        flagged,
      }),
    );
    const data = JSON.parse(raw) as Run;
    data.until =
      data.remaining == null ? null : Date.now() + data.remaining * 1000;
    return data;
  }
  const {
    value,
    status,
    refresh: reload,
  } = useRows(() => call("status"), lesson.id + attempts);
  const run = value?.done
    ? value
    : !value
      ? undefined
      : saved &&
          (!value.id ||
            (saved.id === value.id && saved.revision >= value.revision))
        ? saved
        : value;
  const until = run?.until;
  useEffect(() => {
    if (!until) return;
    const update = () => {
      const t = Date.now();
      tick(t);
      if (t >= until) {
        clearInterval(timer);
        change(undefined);
        reload();
      }
    };
    const timer = setInterval(update, 500);
    update();
    return () => clearInterval(timer);
  }, [until, reload]);
  useEffect(() => {
    if (run?.done) refresh();
  }, [run?.done, refresh]);
  const left = until ? Math.max(0, Math.ceil((until - now) / 1000)) : null;
  async function send(op: string, answer = 0, flag = false) {
    if (guard.current) return;
    guard.current = true;
    lock(true);
    try {
      const next = await call(op, run, answer, flag);
      tick(Date.now());
      change(next);
      if (next.done) refresh();
    } finally {
      guard.current = false;
      lock(false);
    }
  }
  const q = run?.questions?.[index],
    disabled = busy || left === 0;
  return (
    <>
      <Label>
        {lesson.question_count} questions ·{" "}
        {lesson.time_limit ? lesson.time_limit + " minutes" : "Untimed"} ·{" "}
        {3 - attempts} attempts remaining
      </Label>
      <Label>
        Answer every question correctly to pass. Saved answers count when time
        runs out, even if you leave.
      </Label>
      {status}
      {value && !run?.id && !run?.done && (
        <Action
          label="Start quiz"
          disabled={busy}
          onPress={() => send("start")}
        />
      )}
      {run?.id && q && (
        <>
          {left !== null && (
            <Label title>
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left
            </Label>
          )}
          <Label muted>
            Question {index + 1} of {run.questions.length} ·{" "}
            {run.selections.filter(Boolean).length} saved
          </Label>
          <Label title>{q.prompt}</Label>
          {q.choices.map((choice, i) => (
            <Action
              key={i}
              label={choice}
              selected={run.selections[index] === i + 1}
              quiet={run.selections[index] !== i + 1}
              disabled={disabled}
              onPress={() => send("save", i + 1, run.flags[index])}
            />
          ))}
          <Action
            quiet
            disabled={disabled}
            label={run.flags[index] ? "Clear review flag" : "Flag for review"}
            onPress={() =>
              send("save", run.selections[index], !run.flags[index])
            }
          />
          {run.flags.map(
            (f, i) =>
              f && (
                <Action
                  key={i}
                  quiet
                  label={"Review question " + (i + 1)}
                  disabled={disabled}
                  onPress={() => choose(i)}
                />
              ),
          )}
          {index > 0 && (
            <Action
              quiet
              label="Previous question"
              disabled={disabled}
              onPress={() => choose(index - 1)}
            />
          )}
          {index + 1 < run.questions.length && (
            <Action
              label="Next question"
              disabled={disabled}
              onPress={() => choose(index + 1)}
            />
          )}
          <Action
            disabled={disabled || run.selections.includes(0)}
            label="Submit quiz"
            onPress={() => send("finish")}
          />
          <Action
            quiet
            label="Reload saved answers"
            disabled={busy}
            onPress={() => {
              change(undefined);
              reload();
            }}
          />
        </>
      )}
    </>
  );
}
