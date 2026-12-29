import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Page, Label, Panel, Field, Action, MenuRow, useRows } from "./ui";
import { Artwork } from "./Artwork";
import { escapeLike, interests, recentSearch } from "./discovery";
export function Catalog({
  mode,
}: {
  mode: "Home" | "Explore" | "My Learning" | "Wishlist" | "Teaching";
}) {
  const { user } = useAuth(),
    id = user!.id;
  const [category, choose] = useState(""),
    [language, languageSet] = useState(""),
    [difficulty, level] = useState(""),
    [sort, order] = useState(false),
    [filters, apply] = useState({ category: "", language: "", difficulty: "" });
  const history = useRows(
    async () =>
      mode === "Explore"
        ? (await read(db.from("preferences").select("recent").maybeSingle()))
            ?.recent || []
        : [],
    id + mode,
  );
  const picks = useRows(
    async () => {
      if (mode !== "Home") return [];
      const terms = interests(user!.interests);
      const results = await Promise.all(
        terms.slice(0, 3).map(async (term) => ({
          term,
          courses: await read(
            db
              .from("courses")
              .select("id,title")
              .eq("status", "published")
              .ilike("category", "%" + escapeLike(term) + "%")
              .order("created_at", { ascending: false })
              .limit(3),
          ),
        })),
      );
      return results.filter((x) => x.courses.length);
    },
    id + mode + user!.interests,
  );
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
        .order(sort ? "title" : "created_at", { ascending: sort })
        .order("id");
      if (mode === "Teaching") query = query.eq("teacher", id);
      else if (mode !== "My Learning") query = query.eq("status", "published");
      if (
        (mode === "My Learning" && !enrolled.length) ||
        (mode === "Wishlist" && !saved.length)
      )
        return {
          rows: [],
          progress: progress[0],
          unread: unread.length,
          complete: new Set<string>(),
        };
      for (const field of ["category", "language", "difficulty"] as const)
        if (filters[field])
          query = query.ilike(field, "%" + escapeLike(filters[field]) + "%");
      if (mode === "My Learning" || mode === "Wishlist")
        query = query.in(
          "id",
          (mode === "Wishlist" ? saved : enrolled).map((e) => e.course),
        );
      if (search) query = query.ilike("title", "%" + escapeLike(search) + "%");
      const rows = await read(query.range(page * 15, page * 15 + 15));
      const complete = new Set(
        mode === "My Learning"
          ? (
              await read(
                db.from("certificates").select("course").eq("student", id),
              )
            ).map((c) => c.course)
          : [],
      );
      return { rows, progress: progress[0], unread: unread.length, complete };
    },
    JSON.stringify([id, mode, search, page, filters, sort]),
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
          <MenuRow
            icon="location-outline"
            label="Manage my venue"
            onPress={() => router.push("/instructor/venue")}
          />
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
          <Artwork compact />
          <Panel>
            <MenuRow
              icon="compass-outline"
              label="Explore skills"
              hint="Topics, trends and recent courses"
              onPress={() => router.push("/skills")}
            />
            <MenuRow
              icon="map-outline"
              label="Training map"
              hint="Find a business by city"
              onPress={() => router.push("/map")}
            />
            <MenuRow
              icon="people-outline"
              label="Community"
              onPress={() => router.push("/community")}
            />
          </Panel>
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
          {picks.status}
          {picks.value?.map((p) => (
            <Panel key={p.term}>
              <Label title>Because you chose {p.term}</Label>
              {p.courses.map((c) => (
                <Action
                  quiet
                  key={c.id}
                  label={c.title}
                  onPress={() =>
                    router.push({
                      pathname: "/courses/[id]",
                      params: { id: c.id },
                    })
                  }
                />
              ))}
            </Panel>
          ))}
          <Label title>Newest courses</Label>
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
          <MenuRow
            icon="map-outline"
            label="Training map"
            onPress={() => router.push("/map")}
          />
          <MenuRow
            icon="library-outline"
            label="Skill library"
            onPress={() => router.push("/skills")}
          />
          <Field
            label="Course title"
            maxLength={80}
            value={term}
            onChangeText={type}
          />
          <Field
            label="Category or skill"
            value={category}
            onChangeText={choose}
          />
          <Field label="Language" value={language} onChangeText={languageSet} />
          <Field label="Difficulty" value={difficulty} onChangeText={level} />
          <Action
            quiet
            label={sort ? "Order · A to Z" : "Order · newest first"}
            onPress={() => {
              order(!sort);
              go(0);
            }}
          />
          <Action
            label="Search"
            onPress={async () => {
              apply({
                category: category.trim(),
                language: language.trim(),
                difficulty: difficulty.trim(),
              });
              set(term.trim());
              go(0);
              if (term.trim() && history.value) {
                await read(
                  db.from("preferences").upsert({
                    owner: id,
                    recent: recentSearch(term, history.value),
                  }),
                );
                history.refresh();
              }
            }}
          />
          {history.status}
          {!!history.value?.length && (
            <>
              <Label muted>Recent searches</Label>
              {history.value.map((t) => (
                <Action
                  key={t}
                  label={t}
                  quiet
                  onPress={() => {
                    type(t);
                    set(t);
                    go(0);
                  }}
                />
              ))}
              <Action
                quiet
                label="Clear history"
                onPress={async () => {
                  await read(
                    db
                      .from("preferences")
                      .update({ recent: [] })
                      .eq("owner", id)
                      .select()
                      .single(),
                  );
                  history.refresh();
                }}
              />
            </>
          )}
          <Action
            quiet
            label="Find instructors"
            onPress={() => router.push("/creators")}
          />
          <Action
            quiet
            label="Learning goals"
            onPress={() => router.push("/learning-paths")}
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
          {mode === "My Learning" && (
            <Label>
              {value.complete.has(c.id) ? "✓ Completed" : "In progress"}
            </Label>
          )}
          {mode === "Teaching" && <Label>{c.status}</Label>}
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
