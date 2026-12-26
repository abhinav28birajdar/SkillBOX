import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { Page, Panel, Label, Action, useRows } from "@/components/platform/ui";
export default function Marks() {
  const { value, status, refresh } = useRows(async () => {
    const saved = await read(db.from("bookmarks").select("*"));
    if (!saved.length) return [];
    const lessons = await read(
      db
        .from("lessons")
        .select("id,title")
        .in(
          "id",
          saved.map((m) => m.lesson),
        ),
    );
    return saved.map((m) => ({
      ...m,
      title: lessons.find((l) => l.id === m.lesson)?.title,
    }));
  }, "bookmarks");
  return (
    <Page title="Bookmarked lessons">
      {status}
      {value?.length === 0 && <Label>No saved lessons yet.</Label>}
      {value?.map((m) => (
        <Panel key={m.lesson}>
          <Action
            label={m.title + " · " + m.seconds + "s"}
            onPress={() =>
              router.push({
                pathname: "/lessons/[id]/video",
                params: { id: m.lesson, at: String(m.seconds) },
              })
            }
          />
          <Action
            quiet
            label="Remove"
            onPress={async () => {
              await read(
                db
                  .from("bookmarks")
                  .delete()
                  .eq("lesson", m.lesson)
                  .select()
                  .single(),
              );
              refresh();
            }}
          />
        </Panel>
      ))}
    </Page>
  );
}
