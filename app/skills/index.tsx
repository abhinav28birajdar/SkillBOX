import { TopicShelf } from "@/components/platform/TopicShelf";
import { useState } from "react";
import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Label,
  MenuRow,
  Action,
  useRows,
} from "@/components/platform/ui";
import { interests } from "@/components/platform/discovery";
const tabs = [
  "Categories",
  "Recently viewed",
  "Recommended for you",
  "Trending skills",
  "New courses",
  "My skills",
] as const;
export default function Skills() {
  const { user } = useAuth(),
    id = user!.id;
  const [tab, select] = useState<(typeof tabs)[number]>("Categories"),
    [category, choose] = useState("");
  const { value, status, refresh } = useRows(
    async () => {
      const [courses, recent, plan, reviews, certificates] = await Promise.all([
        read(
          (tab === "Categories" && category && category !== "Other"
            ? db
                .from("courses")
                .select("id,title,category,language")
                .eq("category", category)
            : db.from("courses").select("id,title,category,language")
          )
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(100),
        ),
        read(
          db
            .from("recent_courses")
            .select("course")
            .eq("student", id)
            .order("viewed", { ascending: false })
            .limit(30),
        ),
        read(
          db
            .from("preferences")
            .select("preferred_language,daily_minutes")
            .eq("owner", id)
            .maybeSingle(),
        ),
        read(
          db.from("reviews").select("course,rating").order("course").limit(100),
        ),
        read(
          db
            .from("certificates")
            .select("course")
            .eq("student", id)
            .is("revoked_at", null),
        ),
      ]);
      const ids = (items: { course: string }[]) =>
        items.flatMap((i) => courses.filter((c) => c.id === i.course));
      const terms = interests(user!.interests + "," + user!.skills);
      const trending = new Map<string, number>();
      for (const r of reviews)
        trending.set(r.course, (trending.get(r.course) || 0) + 1);
      const popular = courses
        .filter((c) => trending.has(c.id))
        .sort((a, b) => trending.get(b.id)! - trending.get(a.id)!);
      const categories = [
        ...new Set(courses.map((c) => c.category || "Other")),
      ].sort();
      const rows =
        tab === "Recently viewed"
          ? ids(recent)
          : tab === "My skills"
            ? ids(certificates)
            : tab === "Recommended for you"
              ? courses.filter(
                  (c) =>
                    terms.some((t) =>
                      (c.category + " " + c.title)
                        .toLowerCase()
                        .includes(t.toLowerCase()),
                    ) ||
                    (!!plan?.preferred_language &&
                      c.language.toLowerCase() ===
                        plan.preferred_language.toLowerCase()),
                )
              : tab === "Trending skills"
                ? popular
                : tab === "New courses"
                  ? courses.slice(0, 20)
                  : category
                    ? courses.filter(
                        (c) => (c.category || "Other") === category,
                      )
                    : [];
      return { categories, rows, plan };
    },
    JSON.stringify([id, tab, category]),
    "activity_updates",
  );
  return (
    <Page title="Skill library" guide>
      <TopicShelf
        heading="Browse by skill"
        selected={category}
        choose={([name]) => {
          select("Categories");
          choose(category === name ? "" : name);
        }}
      />
      <Panel>
        <Label title>Discover</Label>
        {tabs.map((name) => (
          <MenuRow
            key={name}
            label={name}
            icon={tab === name ? "checkmark-circle" : "ellipse-outline"}
            onPress={() => {
              select(name);
              choose("");
            }}
          />
        ))}
      </Panel>
      {status}
      <Label title>{category || tab}</Label>
      {tab === "Categories" &&
        !category &&
        value?.categories.map((name) => (
          <Action key={name} quiet label={name} onPress={() => choose(name)} />
        ))}
      {tab === "Recommended for you" && (
        <Label muted>
          Based on your interests, skills and preferred course language.
        </Label>
      )}
      {tab === "Trending skills" && (
        <Label muted>
          Ranked by review count in the current catalog sample.
        </Label>
      )}
      {tab === "My skills" && (
        <Label muted>
          Courses for which you have earned a valid certificate.
        </Label>
      )}
      {value &&
        !value.rows.length &&
        !(tab === "Categories" && !category && value.categories.length) && (
          <Label>No matching courses yet.</Label>
        )}
      {value?.rows.map((c) => (
        <Panel key={c.id}>
          <MenuRow
            icon="book-outline"
            label={c.title}
            hint={[c.category, c.language].filter(Boolean).join(" · ")}
            onPress={() =>
              router.push({ pathname: "/courses/[id]", params: { id: c.id } })
            }
          />
        </Panel>
      ))}
      {tab === "Recently viewed" && (
        <Action
          quiet
          label="Clear viewing history"
          onPress={async () => {
            await read(db.from("recent_courses").delete().eq("student", id));
            refresh();
          }}
        />
      )}
      <Panel>
        <MenuRow
          icon="calendar-outline"
          label="Study plan"
          hint={(value?.plan?.daily_minutes ?? 20) + " minutes a day"}
          onPress={() => router.push("/settings/preferences")}
        />
        <MenuRow
          icon="trail-sign-outline"
          label="Learning paths"
          onPress={() => router.push("/learning-paths")}
        />
        <MenuRow
          icon="bookmark-outline"
          label="Bookmarks"
          onPress={() => router.push("/bookmarks")}
        />
        <MenuRow
          icon="heart-outline"
          label="Wishlist"
          onPress={() => router.push("/wishlist")}
        />
        <MenuRow
          icon="trophy-outline"
          label="Achievements"
          onPress={() => router.push("/achievements")}
        />
      </Panel>
    </Page>
  );
}
