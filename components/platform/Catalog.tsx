import { StudioSummary } from "./StudioSummary";
import { SwitchMode, useWorkspace } from "./Workspace";
import { StreakCard } from "./StreakCard";
import { TopicShelf } from "./TopicShelf";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Page, Label, Panel, Field, Action, MenuRow, useRows } from "./ui";
import {
  CourseCard,
  FocusCard,
  Filters,
  Tools,
  SearchBox,
} from "./DiscoveryCards";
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
    [shelf, changeShelf] = useState("All"),
    [expanded, expand] = useState(false),
    [historyWarning, warn] = useState(""),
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
    mode === "Home" && user!.interests ? "activity_updates" : undefined,
    "catalog",
  );
  const [term, type] = useState(""),
    [search, set] = useState(""),
    [page, go] = useState(0);
  const { q } = useLocalSearchParams<{ q?: string }>();
  useEffect(() => {
    if (mode === "Explore" && typeof q === "string") {
      type(q.slice(0, 80));
      set(q.trim().slice(0, 80));
      go(0);
    }
  }, [mode, q]);
  async function submitSearch() {
    apply({ ...filters, category: category.trim(), language: language.trim() });
    set(term.trim());
    go(0);
    expand(false);
    warn("");
    if (term.trim() && history.value)
      try {
        await read(
          db
            .from("preferences")
            .upsert({ owner: id, recent: recentSearch(term, history.value) }),
        );
        history.refresh();
      } catch {
        warn(
          "Search history could not be saved. You can still browse the results.",
        );
      }
  }
  const { value, status, refresh } = useRows(
    async () => {
      const [enrolled, saved, progress, unread] = await Promise.all([
        mode === "My Learning"
          ? read(db.from("enrollments").select("course").eq("student", id))
          : [],
        mode === "Wishlist"
          ? read(db.from("wishlist").select("course").eq("student", id))
          : [],
        mode === "Home"
          ? read(
              db
                .from("progress")
                .select("*")
                .eq("student", id)
                .order("updated_at", { ascending: false })
                .limit(1),
            )
          : [],
        mode === "Home"
          ? read(
              db
                .from("notifications")
                .select("id")
                .eq("seen", false)
                .limit(100),
            )
          : [],
      ]);
      const complete = new Set(
        mode === "My Learning"
          ? (
              await read(
                db
                  .from("certificates")
                  .select("course")
                  .eq("student", id)
                  .is("revoked_at", null),
              )
            ).map((c) => c.course)
          : [],
      );
      const matching = enrolled.filter(
        (e) =>
          shelf === "All" || complete.has(e.course) === (shelf === "Completed"),
      );
      let query = db
        .from("courses")
        .select("*")
        .order(sort ? "title" : "created_at", { ascending: sort })
        .order("id");
      if (mode === "Teaching") query = query.eq("teacher", id);
      else if (mode !== "My Learning") query = query.eq("status", "published");
      if (
        (mode === "My Learning" && !matching.length) ||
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
          (mode === "Wishlist" ? saved : matching).map((e) => e.course),
        );
      if (search) query = query.ilike("title", "%" + escapeLike(search) + "%");
      const rows = await read(query.range(page * 15, page * 15 + 15));
      return { rows, progress: progress[0], unread: unread.length, complete };
    },
    JSON.stringify([id, mode, search, page, filters, sort, shelf]),
    "activity_updates",
    mode === "Explore" ? "catalog" : undefined,
  );
  const workspace = useWorkspace();
  const resume = mode === "Home" ? value?.progress?.lesson : undefined;
  const currentLesson = useRows(
    async () =>
      resume
        ? read(
            db.from("lessons").select("title").eq("id", resume).maybeSingle(),
          )
        : null,
    resume || "none",
  );
  return (
    <Page
      guide
      title={
        mode === "Home"
          ? "Hello, " + user?.name
          : mode === "Teaching"
            ? "Coach studio"
            : mode
      }
      back={(!workspace && mode === "Teaching") || mode === "Wishlist"}
    >
      {(mode === "Home" || mode === "Teaching") && <SwitchMode />}
      {mode === "Teaching" && (
        <>
          <StudioSummary owner={id} />
          <Tools
            items={[
              ["stats-chart-outline", "Analytics", "/instructor/analytics"],
              ["people-outline", "Students", "/instructor/students"],
              ["location-outline", "Manage my venue", "/instructor/venue"],
            ]}
          />
          <Panel>
            <MenuRow
              icon="pie-chart-outline"
              label="Course insights"
              onPress={() => router.push("/instructor/course-insights")}
            />
            <MenuRow
              icon="help-circle-outline"
              label="Course questions"
              onPress={() => router.push("/instructor/qa")}
            />
            <MenuRow
              icon="document-text-outline"
              label="Assignment review"
              onPress={() =>
                router.push({
                  pathname: "/assignments",
                  params: { teach: "1" },
                })
              }
            />
            <MenuRow
              icon="wallet-outline"
              label="Revenue"
              onPress={() => router.push("/instructor/revenue")}
            />
          </Panel>
        </>
      )}
      {mode === "My Learning" && (
        <>
          <Tools
            items={[
              ["time-outline", "Study history", "/progress"],
              ["document-text-outline", "Assignments", "/assignments"],
              ["ribbon-outline", "Certificates", "/certificates"],
            ]}
          />
          <Filters
            options={["All", "In progress", "Completed"]}
            selected={shelf}
            onSelect={(k) => {
              changeShelf(k);
              go(0);
            }}
          />
        </>
      )}
      {status}
      {mode === "Home" && (
        <>
          <SearchBox
            label="Search courses"
            value={term}
            change={type}
            submit={() =>
              router.push({ pathname: "/explore", params: { q: term.trim() } })
            }
            placeholder="What do you want to learn?"
          />
          {value && (
            <FocusCard
              lesson={value.progress?.lesson}
              completed={value.progress?.completed}
              seconds={value.progress?.seconds}
              title={currentLesson.value?.title}
            />
          )}
          <StreakCard />
          <Tools
            items={[
              ["sparkles-outline", "Explore skills", "/skills"],
              ["map-outline", "Training map", "/map"],
              ["people-outline", "Community", "/community"],
            ]}
          />
          <TopicShelf heading="Practice ideas" />
          {user?.role === "teacher" && (
            <Action
              label="Instructor dashboard"
              onPress={() => router.push("/instructor/dashboard")}
            />
          )}
          <Panel>
            <MenuRow
              label={
                "Notifications · " +
                (value?.unread === 100 ? "99+" : (value?.unread ?? "…"))
              }
              icon="notifications-outline"
              onPress={() => router.push("/notifications")}
            />
            <MenuRow
              label="Upcoming classes"
              icon="calendar-outline"
              onPress={() => router.push("/classes")}
            />
          </Panel>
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
        <>
          <SearchBox
            label="Course title"
            value={term}
            change={type}
            submit={() => void submitSearch()}
            placeholder="Search course titles"
          />
          <TopicShelf
            heading=""
            selected={filters.category}
            choose={([name]) => {
              const next = filters.category === name ? "" : name;
              choose(next);
              apply({ ...filters, category: next });
              go(0);
              type("");
              set("");
            }}
          />
          <Filters
            options={["All levels", "Beginner", "Intermediate", "Advanced"]}
            selected={filters.difficulty || "All levels"}
            onSelect={(s) => {
              apply({ ...filters, difficulty: s === "All levels" ? "" : s });
              go(0);
            }}
          />
          <Tools
            items={[
              ["bookmark-outline", "Bookmarks", "/bookmarks"],
              ["map-outline", "Training map", "/map"],
              ["library-outline", "Skill library", "/skills"],
            ]}
          />
          <Action
            quiet
            label={expanded ? "Close filters" : "More filters"}
            onPress={() => expand(!expanded)}
          />
          {expanded && (
            <Panel>
              <Field
                label="Category or skill"
                value={category}
                onChangeText={choose}
              />
              <Field
                label="Language"
                value={language}
                onChangeText={languageSet}
              />
              <Action
                quiet
                label={sort ? "Order · A to Z" : "Order · newest first"}
                onPress={() => {
                  order(!sort);
                  go(0);
                }}
              />
              <Action label="Apply filters" onPress={submitSearch} />
              <Action
                quiet
                label="Reset search"
                onPress={() => {
                  choose("");
                  languageSet("");
                  type("");
                  set("");
                  apply({ category: "", language: "", difficulty: "" });
                  order(false);
                  go(0);
                  expand(false);
                }}
              />
            </Panel>
          )}
          {history.status}
          {!!history.value?.length && expanded && (
            <Panel>
              <Label muted>Recent searches</Label>
              {history.value.map((t) => (
                <MenuRow
                  key={t}
                  icon="time-outline"
                  label={t}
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
            </Panel>
          )}
          {!!historyWarning && <Label muted>{historyWarning}</Label>}
          <Label title>
            {search ? "Results for “" + search + "”" : "Browse courses"}
          </Label>
        </>
      )}
      {value?.rows.length === 0 && (
        <Panel>
          <Label>No courses here yet.</Label>
          {mode === "My Learning" || mode === "Wishlist" ? (
            <Action
              quiet
              label="Browse courses"
              onPress={() => router.push("/explore")}
            />
          ) : mode === "Explore" ? (
            <Label muted>Try a different title or clear your filters.</Label>
          ) : null}
        </Panel>
      )}
      {value?.rows.slice(0, 15).map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          manage={mode === "Teaching"}
          completed={
            mode === "My Learning" ? value.complete.has(course.id) : undefined
          }
        />
      ))}
      {mode === "Explore" && (
        <Tools
          items={[
            ["person-outline", "Find instructors", "/creators"],
            ["trail-sign-outline", "Learning goals", "/learning-paths"],
            ["heart-outline", "Wishlist", "/wishlist"],
          ]}
        />
      )}
      {page > 0 && <Action label="Previous" onPress={() => go(page - 1)} />}
      {value && value.rows.length > 15 && (
        <Action label="Next" onPress={() => go(page + 1)} />
      )}
      <Action quiet label="Refresh" onPress={refresh} />
    </Page>
  );
}
