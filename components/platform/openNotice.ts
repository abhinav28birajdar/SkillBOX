import { router } from "expo-router";
import { db, read } from "@/lib/client";
export async function openNotice(owner: string, id: unknown) {
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
  )
    return;
  const notice = await read(
    db
      .from("notifications")
      .select("*")
      .eq("recipient", owner)
      .eq("id", id)
      .single(),
  );
  const { thread, course, class_id, assignment, milestone } = notice;
  if (thread)
    await read(db.from("threads").select("id").eq("id", thread).single());
  else if (class_id)
    await read(
      db.from("live_sessions").select("id").eq("id", class_id).single(),
    );
  else if (assignment)
    await read(db.from("lessons").select("id").eq("id", assignment).single());
  else if (course)
    await read(db.from("courses").select("id").eq("id", course).single());
  await read(
    db
      .from("notifications")
      .update({ seen: true })
      .eq("recipient", owner)
      .eq("id", id)
      .select("id")
      .single(),
  );
  if ((await db.auth.getSession()).data.session?.user.id !== owner) return;
  if (thread)
    router.push({
      pathname: "/messages/[threadId]",
      params: { threadId: thread },
    });
  else if (class_id)
    router.push({ pathname: "/classes/[id]", params: { id: class_id } });
  else if (assignment)
    router.push({
      pathname: "/lessons/[id]/video",
      params: { id: assignment },
    });
  else if (course)
    router.push({ pathname: "/courses/[id]", params: { id: course } });
  else if (milestone) router.push("/achievements");
  else router.navigate("/notifications");
}
