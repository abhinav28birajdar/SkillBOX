import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Label,
  Panel,
  Page,
  Field,
  useRows,
} from "@/components/platform/ui";
import { escapeLike } from "@/components/platform/discovery";
export default function Directory() {
  const id = useAuth().user!.id,
    [page, go] = useState(0),
    [input, type] = useState(""),
    [category, search] = useState("");
  const { value, status } = useRows(
    async () => {
      let query = db
        .from("courses")
        .select("teacher,title,id")
        .eq("status", "published");
      if (category)
        query = query.ilike("category", "%" + escapeLike(category) + "%");
      const rows = await read(
        query
          .order("teacher")
          .order("id")
          .range(page * 12, page * 12 + 12),
      );
      const list = rows.slice(0, 12);
      const profiles = await Promise.all(
        [...new Set(list.map((r) => r.teacher))].map(
          async (person_id) => (await read(db.rpc("person", { person_id })))[0],
        ),
      );
      return {
        more: rows.length > 12,
        profiles: profiles.filter(Boolean),
        list,
      };
    },
    JSON.stringify([id, page, category]),
  );
  return (
    <Page title="Instructors">
      <Panel>
        <Field label="Teaching category" value={input} onChangeText={type} />
        <Action
          label="Find"
          onPress={() => {
            go(0);
            search(input.trim());
          }}
        />
      </Panel>
      {status}
      {value && !value.profiles.length && (
        <Label>No public instructors on this page.</Label>
      )}
      {value?.profiles.map((p) => (
        <Panel key={p.id}>
          <Label title>{p.name || p.username}</Label>
          <Label>{p.skills}</Label>
          <Action
            label="Profile"
            onPress={() =>
              router.push({ pathname: "/profile/[id]", params: { id: p.id } })
            }
          />
          {value.list
            .filter((c) => c.teacher === p.id)
            .map((c) => (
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
      {page > 0 && <Action label="Previous" onPress={() => go(page - 1)} />}
      {value?.more && <Action label="Next" onPress={() => go(page + 1)} />}
    </Page>
  );
}
