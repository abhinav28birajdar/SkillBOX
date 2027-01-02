import { useMemo, useState } from "react";
import { Image, Linking, View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Label,
  Field,
  Action,
  useRows,
  usePalette,
  MenuRow,
} from "@/components/platform/ui";
import { TopicShelf } from "@/components/platform/TopicShelf";
import { VenueMap } from "@/components/platform/VenueMap";
import {
  mapUrl,
  orderedVenues,
  type Origin,
} from "@/components/platform/venue";
import { escapeLike } from "@/components/platform/discovery";
import type { Row } from "@/types/skillbox";

async function directory(city: string) {
  const venues: Row<"venues">[] = [];
  const index = new Map<string, Set<string>>();
  for (let offset = 0; ; offset += 100) {
    let q = db.from("venues").select("*").eq("listed", true);
    if (city) q = q.ilike("locality", "%" + escapeLike(city) + "%");
    const batch = await read(
      q
        .order("locality")
        .order("owner")
        .range(offset, offset + 99),
    );
    venues.push(...batch);
    if (batch.length < 100) break;
  }
  // Filter by published subjects without requesting private lessons or hidden profiles.
  for (let i = 0; i < venues.length; i += 45) {
    const owners = venues.slice(i, i + 45).map((v) => v.owner);
    for (let start = 0; ; start += 100) {
      const courses = await read(
        db
          .from("courses")
          .select("category,title,teacher")
          .eq("status", "published")
          .in("teacher", owners)
          .order("id")
          .range(start, start + 99),
      );
      for (const row of courses) {
        const topics = index.get(row.teacher) || new Set<string>();
        if (row.category.trim()) topics.add(row.category);
        topics.add(row.title);
        index.set(row.teacher, topics);
      }
      if (courses.length < 100) break;
    }
  }
  return venues.map((v) => ({
    ...v,
    topics: Array.from(index.get(v.owner) || []),
  }));
}
function Coach({
  venue,
}: {
  venue: Row<"venues"> & { topics: string[]; km?: number };
}) {
  const c = usePalette(),
    [failed, fail] = useState(false);
  const { value } = useRows(async () => {
    const [p] = await read(db.rpc("person", { person_id: venue.owner }));
    const photo = p?.avatar?.startsWith(venue.owner + "/")
      ? await db.storage.from("avatars").createSignedUrl(p.avatar, 300)
      : null;
    return { name: p?.name, photo: photo?.data?.signedUrl };
  }, venue.owner);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="View courses"
      onPress={() =>
        router.push({ pathname: "/profile/[id]", params: { id: venue.owner } })
      }
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        padding: 16,
        borderRadius: 24,
        backgroundColor: c.card,
        borderColor: c.line,
        borderWidth: 1,
        marginBottom: -16,
        zIndex: 2,
        marginHorizontal: 8,
      }}
    >
      {value?.photo && !failed ? (
        <Image
          accessibilityLabel="Coach photo"
          source={{ uri: value.photo }}
          onError={() => fail(true)}
          style={{ width: 54, height: 54, borderRadius: 32 }}
        />
      ) : (
        <View
          style={{
            width: 54,
            height: 54,
            borderRadius: 32,
            backgroundColor: c.tint,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="school" size={26} color={c.accent} />
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          style={{ fontSize: c.size.body, color: c.ink, fontFamily: c.bold }}
        >
          {value?.name || venue.name}
        </Text>
        {value?.name && <Label muted>{venue.name}</Label>}
        <Text
          numberOfLines={2}
          style={{
            fontFamily: c.body,
            color: c.muted,
            fontSize: c.size.caption,
          }}
        >
          {[venue.locality, ...venue.topics.slice(0, 2)].join(" · ")}
        </Text>
        {venue.km !== undefined && (
          <Text style={{ fontFamily: c.bold, color: c.accent }}>
            {venue.km.toFixed(1)} km away
          </Text>
        )}
      </View>
      <Ionicons
        name="arrow-up-circle"
        size={33}
        color={c.blue}
        style={{ transform: [{ rotate: "45deg" }] }}
      />
    </Pressable>
  );
}
export default function DirectoryMap() {
  const { user } = useAuth(),
    params = useLocalSearchParams<{ skill?: string }>();
  const [skill, choose] = useState(
      typeof params.skill === "string" ? params.skill.slice(0, 80) : "",
    ),
    [selected, select] = useState(""),
    [input, write] = useState(""),
    [city, search] = useState(""),
    [limit, more] = useState(10),
    [origin, locate] = useState<Origin>(),
    [top, returnTop] = useState(0);
  const { value, status, refresh } = useRows(
    () => directory(city),
    JSON.stringify([city, user?.id]),
    "activity_updates",
    "catalog",
  );
  const rows = useMemo(
    () => orderedVenues(value || [], skill, origin),
    [value, skill, origin],
  );
  const active = rows.find((v) => v.owner === selected) || rows[0],
    map = mapUrl(active);
  function setTopic(topic: string) {
    choose(topic);
    select("");
    more(10);
  }
  async function nearby() {
    if (origin) {
      locate(undefined);
      select("");
      return;
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted)
      throw Error("Location is off. You can search by city instead.");
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const { coords } = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          mayShowUserSettingsDialog: false,
        }),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(Error("Location timed out")),
            15000,
          );
        }),
      ]);
      returnTop((x) => x + 1);
      locate({
        latitude: Math.round(coords.latitude * 1000) / 1000,
        longitude: Math.round(coords.longitude * 1000) / 1000,
      });
      select("");
      more(10);
    } catch {
      throw Error("Couldn’t locate you. Try again or search by city.");
    } finally {
      clearTimeout(timeout);
    }
  }
  return (
    <Page title="Training map" guide scrollTopKey={top}>
      <TopicShelf
        heading=""
        selected={skill}
        choose={([name]) => setTopic(name === skill ? "" : name)}
      />
      {status}
      {active && (
        <View>
          <Coach key={active.owner} venue={active} />
          <VenueMap
            key={[active.owner, active.lat_e4, active.lon_e4].join("/")}
            active={active}
            rows={rows}
            select={select}
          />
        </View>
      )}
      {active && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Action
              label="Get directions"
              onPress={() => Linking.openURL(map.directions!)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Action
              quiet
              label="Open map"
              onPress={() => Linking.openURL(map.open)}
            />
          </View>
        </View>
      )}

      {value && !active && (
        <Panel>
          <Label title>No matching venues</Label>
          <Label muted>
            Try a different skill or area. Only coaches who list a public venue
            appear here.
          </Label>
        </Panel>
      )}
      <Action
        label={origin ? "Stop using location" : "Find nearest coaches"}
        onPress={nearby}
      />
      <Label muted>
        {origin
          ? "Sorted by straight-line distance from your approximate position."
          : "Optional one-time location for distance sorting on this device. Your coordinates stay out of the course database."}
      </Label>
      <Field
        label="City or area"
        maxLength={100}
        value={input}
        onChangeText={write}
      />
      <Field
        label="Skill or venue"
        maxLength={80}
        value={skill}
        onChangeText={setTopic}
      />
      <Action
        label="Find venues"
        onPress={() => {
          search(input.trim());
          returnTop((x) => x + 1);
          select("");
          more(10);
          refresh();
        }}
      />
      {(city || skill || input) && (
        <Action
          quiet
          label="Clear filters"
          onPress={() => {
            setTopic("");
            write("");
            search("");
          }}
        />
      )}
      {rows.length > 1 && <Label title>Choose a venue</Label>}
      {rows
        .filter((v) => v.owner !== active?.owner)
        .slice(0, limit)
        .map((v) => (
          <Panel key={v.owner}>
            <MenuRow
              label={v.name}
              hint={[
                v.locality,
                v.km === undefined ? "" : v.km.toFixed(1) + " km",
                v.topics[0],
              ]
                .filter(Boolean)
                .join(" · ")}
              icon="location-outline"
              onPress={() => {
                select(v.owner);
                returnTop((x) => x + 1);
              }}
            />
          </Panel>
        ))}
      {rows.length > limit + 1 && (
        <Action
          quiet
          label="Show more venues"
          onPress={() => more(limit + 10)}
        />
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
