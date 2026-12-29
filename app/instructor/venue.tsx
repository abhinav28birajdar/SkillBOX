import { useState } from "react";
import { Linking } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import type { Row } from "@/types/skillbox";
import { coordinates, mapUrl } from "@/components/platform/venue";
import {
  Page,
  Panel,
  Label,
  Action,
  Field,
  useRows,
} from "@/components/platform/ui";
export default function Venue() {
  const owner = useAuth().user!.id;
  const { value, status, refresh } = useRows(
    () => read(db.from("venues").select("*").eq("owner", owner).maybeSingle()),
    owner,
  );
  return (
    <Page title="Business location">
      {status}
      {value !== undefined && (
        <Editor
          key={JSON.stringify(value)}
          owner={owner}
          row={value}
          refresh={refresh}
        />
      )}
    </Page>
  );
}
function Editor({
  row,
  owner,
  refresh,
}: {
  row: Row<"venues"> | null;
  owner: string;
  refresh: () => void;
}) {
  const [name, setName] = useState(row?.name || ""),
    [city, setCity] = useState(row?.locality || ""),
    [lat, setLat] = useState(row ? String(row.lat_e4 / 10000) : ""),
    [lon, setLon] = useState(row ? String(row.lon_e4 / 10000) : ""),
    [confirm, ask] = useState(false),
    [saved, show] = useState("");
  async function save(listed: boolean) {
    if (name.trim().length < 2 || city.trim().length < 2)
      throw Error("Enter the business name and city.");
    const point = coordinates(lat, lon);
    if (listed && !confirm) {
      ask(true);
      return;
    }
    await read(
      db
        .from("venues")
        .upsert({
          owner,
          name: name.trim(),
          locality: city.trim(),
          ...point,
          listed,
        })
        .select()
        .single(),
    );
    ask(false);
    show(listed ? "Published" : "Saved privately");
    refresh();
  }
  return (
    <Panel>
      <Label title>{row?.listed ? "Listed on the map" : "Private venue"}</Label>
      <Label>
        Use a public teaching venue only. Publishing shares its name and
        coordinates with signed-in members and loads the map from OpenStreetMap.
        Never use a home address.
      </Label>
      <Field
        label="Business name"
        value={name}
        maxLength={100}
        onChangeText={(v) => {
          setName(v);
          ask(false);
        }}
      />
      <Field
        label="City or area"
        value={city}
        maxLength={140}
        onChangeText={(v) => {
          setCity(v);
          ask(false);
        }}
      />
      <Label muted>
        Copy decimal coordinates from your map app. They will be rounded to four
        decimal places.
      </Label>
      <Field
        label="Latitude"
        value={lat}
        onChangeText={(v) => {
          setLat(v);
          ask(false);
        }}
      />
      <Field
        label="Longitude"
        value={lon}
        onChangeText={(v) => {
          setLon(v);
          ask(false);
        }}
      />
      <Action
        quiet
        label="Preview on OpenStreetMap"
        onPress={() => Linking.openURL(mapUrl(coordinates(lat, lon)).open)}
      />
      <Action
        label={confirm ? "Confirm public venue" : "Publish venue"}
        onPress={() => save(true)}
      />
      <Action
        quiet
        label={row?.listed ? "Unlist and save privately" : "Save privately"}
        onPress={() => save(false)}
      />
      {row && (
        <Action
          quiet
          label={saved === "remove" ? "Confirm removal" : "Remove venue"}
          onPress={async () => {
            if (saved !== "remove") {
              show("remove");
              return;
            }
            await read(
              db.from("venues").delete().eq("owner", owner).select().single(),
            );
            refresh();
          }}
        />
      )}
      {!!saved && saved !== "remove" && <Label>{saved}</Label>}
    </Panel>
  );
}
