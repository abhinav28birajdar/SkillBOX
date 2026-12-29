import { useState } from "react";
import { Linking } from "react-native";
import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Field,
  Action,
  Label,
  useRows,
} from "@/components/platform/ui";
import { MapFrame } from "@/components/platform/MapFrame";
import { mapUrl } from "@/components/platform/venue";
import { escapeLike } from "@/components/platform/discovery";
export default function DirectoryMap() {
  const { user } = useAuth(),
    [selected, select] = useState(""),
    [input, write] = useState(""),
    [city, search] = useState(""),
    [page, go] = useState(0);
  const { value, status, refresh } = useRows(
    async () => {
      let q = db.from("venues").select("*").eq("listed", true);
      if (city) q = q.ilike("locality", "%" + escapeLike(city) + "%");
      return read(
        q
          .order("locality")
          .order("owner")
          .range(page * 15, page * 15 + 15),
      );
    },
    JSON.stringify([city, page, user?.id]),
  );
  const rows = value?.slice(0, 15),
    active = rows?.find((v) => v.owner === selected) || rows?.[0],
    map = mapUrl(active);
  return (
    <Page title="Training map">
      <Label muted>
        Explore public teaching venues. Select a business to center the map. No
        device location is needed.
      </Label>
      <Field
        label="City or area"
        value={input}
        maxLength={100}
        onChangeText={write}
      />
      <Action
        label="Find venues"
        onPress={() => {
          go(0);
          search(input.trim());
          select("");
          refresh();
        }}
      />
      {status}
      <MapFrame uri={map.embed} />
      <Label muted>© OpenStreetMap contributors</Label>
      <Action
        label={
          active ? "Open " + active.name + " in Maps" : "Explore OpenStreetMap"
        }
        quiet
        onPress={() => Linking.openURL(map.open)}
      />
      {value?.length === 0 && (
        <Label>
          {city
            ? "No matching venues. Try another area."
            : "No businesses have shared a training venue yet."}
        </Label>
      )}
      {rows?.map((v) => (
        <Panel key={v.owner}>
          <Label title>{v.name}</Label>
          <Label>{v.locality}</Label>
          <Action
            quiet={v.owner !== active?.owner}
            label={v.owner === active?.owner ? "On the map" : "Show on map"}
            onPress={() => select(v.owner)}
          />
          <Action
            quiet
            label="View courses"
            onPress={() =>
              router.push({
                pathname: "/profile/[id]",
                params: { id: v.owner },
              })
            }
          />
        </Panel>
      ))}
      {page > 0 && <Action label="Previous" onPress={() => go(page - 1)} />}
      {value && value.length > 15 && (
        <Action label="Next" onPress={() => go(page + 1)} />
      )}
      {user?.role === "teacher" && (
        <Action
          label="Manage my venue"
          onPress={() => router.push("/instructor/venue")}
        />
      )}
    </Page>
  );
}
