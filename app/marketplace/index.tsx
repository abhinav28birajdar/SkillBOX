import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
} from "@/components/platform/ui";

export default function Marketplace() {
  const [search, set] = useState("");
  const { value, status } = useRows(
    () =>
      read(
        db
          .from("courses")
          .select("id,title,category,language,description")
          .eq("status", "published")
          .eq("price", 0)
          .order("created_at", { ascending: false }),
      ),
    useAuth().user!.id,
  );
  const matches = value?.filter((c) =>
    [c.title, c.category, c.language]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <Page title="Free courses">
      <Field
        label="Search by course, topic or language"
        value={search}
        onChangeText={set}
      />
      {status}
      {matches?.length === 0 && <Label>No matching courses.</Label>}
      {matches?.map((c) => (
        <Panel key={c.id}>
          <Label muted>
            {c.category} · {c.language}
          </Label>
          <Label title>{c.title}</Label>
          <Label>{c.description}</Label>
          <Action
            label="View course"
            onPress={() =>
              router.push({ pathname: "/courses/[id]", params: { id: c.id } })
            }
          />
        </Panel>
      ))}
    </Page>
  );
}
