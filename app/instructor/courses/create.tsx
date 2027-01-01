import { skills } from "@/components/platform/skills";
import { TopicShelf } from "@/components/platform/TopicShelf";
import { AssessmentEditor } from "@/components/platform/Assessment";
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
import { checkBasics, checkLesson } from "@/components/platform/curriculum";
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
  const [custom, customize] = useState(
    !!form.category && !skills.some((t) => t[0] === form.category),
  );
  const [section, moduleName] = useState(""),
    [heading, title] = useState(""),
    [content, body] = useState(""),
    [mode, choose] = useState("article"),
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
  const [quizEdited, editQuiz] = useState(false);
  const [saved, showSaved] = useState(false);
  const unsaved = !!(heading.trim() || content.trim() || path || quizEdited);
  async function save(next: number, close = false) {
    if (step === 2 && unsaved)
      throw Error(
        "Save the lesson or discard its changes before leaving the curriculum.",
      );
    if (next > step) {
      checkBasics(form.title, form.description);
      if (!form.category.trim() || Array.from(form.category.trim()).length > 80)
        throw Error(
          "Choose a skill or enter one under Other (up to 80 characters).",
        );
      if (step >= 2 && !value?.length)
        throw Error("Add at least one lesson before continuing.");
    } else if (
      Array.from(form.title.trim()).length < 3 ||
      Array.from(form.title.trim()).length > 160
    )
      throw Error("Use 3–160 characters for the course title.");
    const patch = {
      ...form,
      category: form.category.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      step: next,
    };
    if (!id) {
      const row = await read(
        db.from("courses").insert(patch).select().single(),
      );
      if (!close) router.setParams({ id: row.id });
    } else {
      await read(
        db
          .from("courses")
          .update(patch)
          .eq("id", id)
          .eq("status", "draft")
          .select()
          .single(),
      );
      setStep(next);
    }
    if (close) router.replace("/instructor/dashboard");
    showSaved(false);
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
          <Label muted>
            Give your draft a title. Add a description before continuing to
            lessons.
          </Label>
          <TopicShelf
            heading="Choose a skill or enter your own"
            selected={form.category}
            choose={(t) => {
              customize(false);
              set({ ...form, category: t[0] });
            }}
            other={() => {
              customize(true);
              set({ ...form, category: "" });
            }}
          />
          {custom ? (
            <Field
              label="Other skill"
              value={form.category}
              maxLength={80}
              onChangeText={(category) => set({ ...form, category })}
            />
          ) : (
            <Action
              quiet
              label="Other"
              onPress={() => {
                customize(true);
                set({ ...form, category: "" });
              }}
            />
          )}
          {(Object.keys(form) as (keyof typeof form)[])
            .filter((k) => k !== "category")
            .map((k) => (
              <Field
                key={k}
                label={k[0].toUpperCase() + k.slice(1)}
                multiline={k === "description" || k === "outcomes"}
                value={form[k]}
                onChangeText={(v) => set({ ...form, [k]: v })}
              />
            ))}
        </Panel>
      )}
      {step === 4 && (
        <Panel>
          <Label title>{form.title}</Label>
          <Label>{form.category}</Label>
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
            {l.question_count > 0 && (
              <Label>
                {l.question_count} questions ·{" "}
                {l.time_limit ? l.time_limit + " minutes" : "Untimed"}
              </Label>
            )}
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
          <Label title>Add a lesson</Label>
          <Label muted>
            Enter the module, title and content, then save this lesson before
            moving on.
          </Label>
          {saved && <Label>Lesson saved to your draft.</Label>}
          <Field label="Module" value={section} onChangeText={moduleName} />
          <Field label="Lesson title" value={heading} onChangeText={title} />
          {["article", "quiz", "assignment", "video", "document"].map((k) => (
            <Action
              key={k}
              quiet={mode !== k}
              disabled={k !== mode && (!!path || quizEdited)}
              label={k}
              onPress={() => {
                if (mode === k) return;
                choose(k);
                showSaved(false);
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
            <AssessmentEditor
              onEdit={editQuiz}
              cid={id}
              section={section}
              heading={heading}
              instructions={content}
              added={() => {
                title("");
                body("");
                editQuiz(false);
                showSaved(true);
                refresh();
              }}
            />
          )}
          {["video", "document"].includes(mode) && (
            <Action
              label={
                path
                  ? "Uploaded · replace"
                  : mode === "video"
                    ? "Upload MP4"
                    : "Upload PDF"
              }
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
          {mode !== "quiz" && (
            <Action
              label="Add lesson"
              onPress={async () => {
                checkLesson(section, heading, content, mode, path);
                await read(
                  db.rpc("add_lesson", {
                    cid: id,
                    section: section.trim(),
                    heading: heading.trim(),
                    content: content.trim(),
                    mode,
                    ...(path ? { object_path: path } : {}),
                  }),
                );
                title("");
                body("");
                file("");
                showSaved(true);
                refresh();
              }}
            />
          )}
          {unsaved && (
            <Action
              quiet
              label="Discard unsaved lesson"
              onPress={() => {
                title("");
                body("");
                file("");
                choose("article");
                editQuiz(false);
                showSaved(false);
              }}
            />
          )}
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
              checkBasics(form.title, form.description);
              if (!value?.length)
                throw Error(
                  "Go back to Curriculum and add a lesson before publishing.",
                );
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
      <Action
        quiet
        label="Save draft and exit"
        onPress={() => save(step, true)}
      />
    </Page>
  );
}
