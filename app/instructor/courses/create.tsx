import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import * as Picker from "expo-document-picker";
import { randomUUID } from "expo-crypto";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Field,
  Label,
  Action,
  useRows,
} from "@/components/platform/ui";
import type { Row } from "@/types/skillbox";
import { Due } from "@/components/platform/Due";
export default function Create() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const { value, status } = useRows(
    async () => ({
      draft: id
        ? await read(
            db
              .from("courses")
              .select("*")
              .eq("id", id)
              .eq("teacher", user!.id)
              .eq("status", "draft")
              .single(),
          )
        : undefined,
    }),
    id || "new",
  );
  return value ? (
    <Wizard key={id} draft={value.draft} />
  ) : (
    <Page title="Course draft">{status}</Page>
  );
}
function Wizard({ draft }: { draft?: Row<"courses"> }) {
  const id = draft?.id;
  const [step, setStep] = useState(draft?.step || 1);
  const [form, set] = useState({
    title: draft?.title || "",
    description: draft?.description || "",
    category: draft?.category || "",
    outcomes: draft?.outcomes || "",
    language: draft?.language || "English",
    difficulty: draft?.difficulty || "Beginner",
  });
  const [section, moduleName] = useState(""),
    [heading, title] = useState(""),
    [content, body] = useState(""),
    [mode, choose] = useState("article"),
    [options, list] = useState(""),
    [solution, answer] = useState(""),
    [path, file] = useState("");
  const { value, status, refresh } = useRows(
    async () =>
      id
        ? read(
            db.from("lessons").select("*").eq("course", id).order("position"),
          )
        : [],
    id || "new",
  );
  async function save(next: number) {
    const patch = { ...form, step: next };
    if (!id) {
      const row = await read(
        db.from("courses").insert(patch).select().single(),
      );
      router.setParams({ id: row.id });
    } else {
      await read(
        db.from("courses").update(patch).eq("id", id).select().single(),
      );
      setStep(next);
    }
  }
  return (
    <Page
      title={
        step +
        " of 5 · " +
        ["Basics", "Curriculum", "Access", "Preview", "Publish"][step - 1]
      }
    >
      {status}
      {step === 1 && (
        <Panel>
          {(Object.keys(form) as (keyof typeof form)[]).map((k) => (
            <Field
              key={k}
              label={k}
              value={form[k]}
              onChangeText={(v) => set({ ...form, [k]: v })}
            />
          ))}
        </Panel>
      )}
      {step === 4 && (
        <Panel>
          <Label title>{form.title}</Label>
          <Label>{form.description}</Label>
          <Label>{form.outcomes}</Label>
        </Panel>
      )}
      {(step === 2 || step === 4) &&
        value?.map((l) => (
          <Panel key={l.id}>
            <Label muted>
              {l.module} · {l.kind}
            </Label>
            <Label title>
              {l.position}. {l.title}
            </Label>
            <Label>{l.body}</Label>
            {l.kind === "assignment" && (
              <Due lesson={l.id} deadline={l.deadline} refresh={refresh} />
            )}
            {l.kind === "video" && (
              <Action
                quiet
                label={
                  l.downloadable
                    ? "Disable offline playback"
                    : "Allow offline playback for 24 hours"
                }
                onPress={async () => {
                  await read(
                    db.rpc("allow_download", {
                      lid: l.id,
                      enabled: !l.downloadable,
                    }),
                  );
                  refresh();
                }}
              />
            )}
          </Panel>
        ))}
      {step === 2 && id && (
        <Panel>
          <Field label="Module" value={section} onChangeText={moduleName} />
          <Field label="Lesson title" value={heading} onChangeText={title} />
          {["article", "quiz", "assignment", "video", "document"].map((k) => (
            <Action
              key={k}
              quiet={mode !== k}
              label={k}
              onPress={() => {
                choose(k);
                file("");
              }}
            />
          ))}
          <Field
            label="Content or instructions"
            value={content}
            multiline
            onChangeText={body}
          />
          {mode === "quiz" && (
            <>
              <Field
                label="Choices, one per line"
                multiline
                value={options}
                onChangeText={list}
              />
              <Field
                label="Correct choice number (starts at 1)"
                keyboardType="number-pad"
                value={solution}
                onChangeText={answer}
              />
            </>
          )}
          {["video", "document"].includes(mode) && (
            <Action
              label={path ? "Uploaded · replace" : "Upload MP4 or PDF"}
              onPress={async () => {
                const type = mode === "video" ? "video/mp4" : "application/pdf";
                const picked = await Picker.getDocumentAsync({ type });
                if (picked.canceled) return;
                const f = picked.assets[0];
                if (!f.size || f.size > 50000000)
                  throw Error("Choose a file under 50 MB with a known size.");
                const data = await (await fetch(f.uri)).arrayBuffer();
                const signature = String.fromCharCode(
                  ...new Uint8Array(data.slice(0, 8)),
                );
                if (
                  mode === "video"
                    ? signature.slice(4) !== "ftyp"
                    : !signature.startsWith("%PDF-")
                )
                  throw Error("Invalid file format");
                file(
                  (
                    await read(
                      db.storage
                        .from("lessons")
                        .upload(id + "/" + randomUUID(), data, {
                          contentType: type,
                        }),
                    )
                  ).path,
                );
              }}
            />
          )}
          <Action
            label="Add lesson"
            onPress={async () => {
              await read(
                db.rpc("add_lesson", {
                  cid: id,
                  section,
                  heading,
                  content,
                  mode,
                  ...(mode === "quiz"
                    ? {
                        options: options
                          .split("\n")
                          .map((x) => x.trim())
                          .filter(Boolean),
                        solution: Number(solution),
                      }
                    : {}),
                  ...(path ? { object_path: path } : {}),
                }),
              );
              title("");
              body("");
              file("");
              list("");
              answer("");
              refresh();
            }}
          />
        </Panel>
      )}
      {step === 3 && (
        <Label>Free enrollment. Only enrolled learners can open lessons.</Label>
      )}
      {step === 5 && id ? (
        <Panel>
          <Label>
            Publishing makes your course visible to learners and locks the
            curriculum.
          </Label>
          <Action
            label="Publish course"
            onPress={async () => {
              await read(db.rpc("publish_course", { cid: id }));
              router.replace({ pathname: "/courses/[id]", params: { id } });
            }}
          />
        </Panel>
      ) : (
        <Action
          label="Save and continue"
          disabled={step === 2 && !value?.length}
          onPress={() => save(step + 1)}
        />
      )}
      {step > 1 && (
        <Action quiet label="Previous step" onPress={() => save(step - 1)} />
      )}
    </Page>
  );
}
