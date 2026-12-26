import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { Page, Panel, Action, Label, useRows } from "@/components/platform/ui";
export default function Inbox() {
  const { value, status, refresh } = useRows(async () => {
    const threads = await read(db.from("threads").select("*"));
    const courses = await read(
      db
        .from("courses")
        .select("id,title")
        .in(
          "id",
          threads.map((t) => t.course),
        ),
    );
    return threads.map((t) => ({
      ...t,
      title: courses.find((c) => c.id === t.course)?.title,
    }));
  }, "inbox");
  return (
    <Page title="Messages" back={false}>
      {status}
      {value?.length === 0 && (
        <Label>
          Open an enrolled course to ask your instructor a question.
        </Label>
      )}
      {value?.map((t) => (
        <Panel key={t.id}>
          <Action
            label={t.title || "Conversation"}
            onPress={() =>
              router.push({
                pathname: "/messages/[threadId]",
                params: { threadId: t.id },
              })
            }
          />
        </Panel>
      ))}
      <Action quiet label="Refresh" onPress={refresh} />
    </Page>
  );
}
