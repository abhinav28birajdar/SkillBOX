import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Page, Label, Panel, Field, Action, useRows } from "./ui";
export function Catalog({
  mode,
}: {
  mode: "Home" | "Explore" | "My Learning" | "Wishlist" | "Teaching";
}) {
  const { user } = useAuth(),
    id = user!.id;
  const [term, type] = useState(""),
    [search, set] = useState(""),
    [page, go] = useState(0);
  const { value, status, refresh } = useRows(
    async () => {
      const [enrolled, saved, progress, unread] = await Promise.all([
        read(db.from("enrollments").select("course").eq("student", id)),
        read(db.from("wishlist").select("course").eq("student", id)),
        read(
          db
            .from("progress")
            .select("*")
            .eq("student", id)
            .order("updated_at", { ascending: false })
            .limit(1),
        ),
        read(db.from("notifications").select("id").eq("seen", false)),
      ]);
      let query = db
        .from("courses")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id");
      if (mode === "Teaching") query = query.eq("teacher", id);
      else query = query.eq("status", "published");
      if (mode === "My Learning" || mode === "Wishlist")
        query = query.in(
          "id",
          (mode === "Wishlist" ? saved : enrolled).map((e) => e.course),
        );
      if (search) query = query.ilike("title", "%" + search + "%");
      const rows = await read(query.range(page * 15, page * 15 + 15));
      return { rows, progress: progress[0], unread: unread.length };
    },
    [id, mode, search, page].join(":"),
    "progress",
    "student=eq." + id,
  );
  return (
    <Page
      title={mode === "Home" ? "Hello, " + user?.name : mode}
      back={mode === "Teaching" || mode === "Wishlist"}
    >
      {mode === "Teaching" && (
        <Action
          quiet
          label="Analytics"
          onPress={() => router.push("/instructor/analytics")}
        />
      )}
      {mode === "Teaching" && (
        <>
          <Action
            quiet
            label="Students"
            onPress={() => router.push("/instructor/students")}
          />
          <Action
            quiet
            label="Course insights"
            onPress={() => router.push("/instructor/course-insights")}
          />
          <Action
            quiet
            label="Course questions"
            onPress={() => router.push("/instructor/qa")}
          />
          <Action
            quiet
            label="Revenue"
            onPress={() => router.push("/instructor/revenue")}
          />
        </>
      )}
      {mode === "My Learning" && (
        <Action
          quiet
          label="Study history"
          onPress={() => router.push("/progress")}
        />
      )}
      {status}
      {mode === "Home" && (
        <>
          <Action
            label={"Notifications · " + (value?.unread ?? "…")}
            quiet
            onPress={() => router.push("/notifications")}
          />
          {value?.progress && (
            <Panel>
              <Label title>Continue learning</Label>
              <Action
                label={"Resume at " + value.progress.seconds + "s"}
                onPress={() =>
                  router.push({
                    pathname: "/lessons/[id]/video",
                    params: { id: value.progress.lesson },
                  })
                }
              />
            </Panel>
          )}
          <Action
            quiet
            label="Upcoming classes"
            onPress={() => router.push("/classes")}
          />
          <Label title>Recently published</Label>
        </>
      )}
      {mode === "Teaching" && (
        <Action
          label="Create course"
          onPress={() => router.push("/instructor/courses/create")}
        />
      )}
      {mode === "Explore" && (
        <Panel>
          <Field label="Course title" value={term} onChangeText={type} />
          <Action
            label="Search"
            onPress={() => {
              set(term.trim());
              go(0);
            }}
          />
          <Action
            quiet
            label="Wishlist"
            onPress={() => router.push("/wishlist")}
          />
        </Panel>
      )}
      {value?.rows.length === 0 && <Label>No courses here yet.</Label>}
      {value?.rows.slice(0, 15).map((c) => (
        <Panel key={c.id}>
          <Label muted>
            {[c.category, c.difficulty, c.language].filter(Boolean).join(" · ")}
          </Label>
          <Label title>{c.title}</Label>
          <Label>{c.description}</Label>
          <Action
            label={c.status === "draft" ? "Continue draft" : "View course"}
            onPress={() =>
              router.push(
                c.status === "draft"
                  ? {
                      pathname: "/instructor/courses/create",
                      params: { id: c.id },
                    }
                  : { pathname: "/courses/[id]", params: { id: c.id } },
              )
            }
          />
        </Panel>
      ))}
      {page > 0 && <Action label="Previous" onPress={() => go(page - 1)} />}
      {value && value.rows.length > 15 && (
        <Action label="Next" onPress={() => go(page + 1)} />
      )}
      <Action quiet label="Refresh" onPress={refresh} />
    </Page>
  );
}
