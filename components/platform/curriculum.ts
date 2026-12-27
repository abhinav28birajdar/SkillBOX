export function checkBasics(title: string, description: string) {
  const length = Array.from(title.trim()).length;
  if (length < 3 || length > 160)
    throw Error("Use 3–160 characters for the course title.");
  if (!description.trim()) throw Error("Describe what learners will study.");
}

export function checkLesson(
  section: string,
  title: string,
  body: string,
  kind: string,
  path: string,
) {
  if (!section.trim() || !title.trim() || !body.trim())
    throw Error("Enter the module, lesson title and content or instructions.");
  if (kind === "video" && !path)
    throw Error("Upload an MP4 before adding this video.");
  if (kind === "document" && !path)
    throw Error("Upload a PDF before adding this document.");
}

export function nextLesson(
  lessons: { id: string }[],
  progress: { lesson: string; completed: boolean }[],
) {
  const completed = new Set(
    progress.filter((p) => p.completed).map((p) => p.lesson),
  );
  const next = lessons.find((l) => !completed.has(l.id));
  if (!next) return null;
  const started = new Set(progress.map((p) => p.lesson));
  return {
    id: next.id,
    label: lessons.some((l) => started.has(l.id))
      ? "Resume course"
      : "Start course",
  };
}
