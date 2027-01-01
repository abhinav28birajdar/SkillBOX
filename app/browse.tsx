import { TopicShelf } from "@/components/platform/TopicShelf";
import { useState } from "react";
import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Action,
  Panel,
  Label,
  useRows,
  MenuRow,
} from "@/components/platform/ui";
import { SearchBox, Filters } from "@/components/platform/DiscoveryCards";
type Summary = {
  id: string;
  title: string;
  summary: string;
  category: string;
  language: string;
  difficulty: string;
};
export default function Browse() {
  const { user } = useAuth();
  const [input, type] = useState(""),
    [term, set] = useState(""),
    [page, move] = useState(0);
  function search(value: string) {
    type(value);
    set(value.trim().slice(0, 80));
    move(0);
  }
  const { value, status } = useRows(
    async () =>
      JSON.parse(
        await read(db.rpc("browse_courses", { term, page_number: page })),
      ) as Summary[],
    JSON.stringify([term, page]),
  );
  const fields = [
    ...new Set(
      value
        ?.slice(0, 12)
        .map((c) => c.category)
        .filter(Boolean),
    ),
  ].filter((c) => c !== "All");
  return (
    <Page title="Explore skills">
      <Label muted>
        Browse free courses. Sign in to meet your instructor, view the
        curriculum and join a class.
      </Label>
      <TopicShelf
        heading=""
        selected={term}
        choose={([name]) => search(name === term ? "" : name)}
      />
      <SearchBox
        label="Search courses"
        placeholder="Skill, subject or language"
        value={input}
        change={type}
        submit={() => search(input)}
      />
      {(!!fields.length || !!term) && (
        <Filters
          options={["All", ...fields]}
          selected={term || "All"}
          onSelect={(f) => search(f === "All" ? "" : f)}
        />
      )}
      {status}
      {value?.length === 0 && (
        <Panel>
          <Label title>
            {term ? "No matching courses" : "No courses here yet"}
          </Label>
          <Label muted>
            {term
              ? "Try a broader subject or clear your search."
              : "Published courses will appear here as instructors add them."}
          </Label>
          {!!term && (
            <Action quiet label="Clear search" onPress={() => search("")} />
          )}
        </Panel>
      )}
      {value?.slice(0, 12).map((c) => (
        <Panel key={c.id}>
          <Label muted>
            {[c.category, c.language, c.difficulty].filter(Boolean).join(" · ")}
          </Label>
          <Label title>{c.title}</Label>
          <Label>{c.summary}</Label>
          <Action
            label={user ? "View course" : "Sign in to view course"}
            onPress={() =>
              router.push(
                user
                  ? { pathname: "/courses/[id]", params: { id: c.id } }
                  : { pathname: "/login", params: { course: c.id } },
              )
            }
          />
        </Panel>
      ))}
      {value && value.length > 12 && page < 9999 && (
        <Action label="Next courses" onPress={() => move(page + 1)} />
      )}
      {page > 0 && (
        <Action quiet label="Previous courses" onPress={() => move(page - 1)} />
      )}
      {!user && (
        <MenuRow
          icon="person-add-outline"
          label="Create an account"
          onPress={() => router.push("/role-selection")}
        />
      )}
    </Page>
  );
}
