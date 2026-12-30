import { useState } from "react";
import { Linking, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
  usePalette,
} from "@/components/platform/ui";
import { MapFrame } from "@/components/platform/MapFrame";
import { mapUrl } from "@/components/platform/venue";
import { escapeLike } from "@/components/platform/discovery";
export default function DirectoryMap() {
  const c = usePalette();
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
        Search public training venues by area. Your location stays private.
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
      <View style={{ gap: 0 }}>
        <MapFrame uri={map.embed} />
        {active && (
          <View
            style={{
              backgroundColor: c.card,
              borderColor: c.line,
              borderWidth: 1,
              marginHorizontal: 12,
              marginTop: -14,
              borderRadius: 24,
              padding: 16,
              gap: 12,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View
                style={{
                  borderRadius: 17,
                  backgroundColor: c.gold,
                  padding: 12,
                }}
              >
                <Ionicons name="storefront-outline" size={24} color="#18382d" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: c.title,
                    color: c.ink,
                    fontSize: 22 * c.scale,
                  }}
                >
                  {active.name}
                </Text>
                <Label muted>{active.locality}</Label>
              </View>
            </View>
            {map.directions && (
              <Action
                label="Get directions"
                onPress={() => Linking.openURL(map.directions!)}
              />
            )}
            <Action
              quiet
              label="View courses"
              onPress={() =>
                router.push({
                  pathname: "/profile/[id]",
                  params: { id: active.owner },
                })
              }
            />
          </View>
        )}
      </View>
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
      {rows
        ?.filter((v) => v.owner !== active?.owner)
        .map((v) => (
          <Panel key={v.owner}>
            <Label title>{v.name}</Label>
            <Label>{v.locality}</Label>
            <Action quiet label="Show on map" onPress={() => select(v.owner)} />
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
