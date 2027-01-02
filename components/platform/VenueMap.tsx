import { useState, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  PanResponder,
  Platform,
  Linking,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { worldPoint, tileLayout } from "./venue";
import { usePalette } from "./ui";

type Point = { lat_e4: number; lon_e4: number; owner: string; name: string };
const height = 286;

export function VenueMap({
  active,
  rows,
  select,
}: {
  active: Point;
  rows: Point[];
  select: (owner: string) => void;
}) {
  const c = usePalette();
  const [width, measure] = useState(0),
    [zoom, scale] = useState(14),
    [shift, pan] = useState({ x: 0, y: 0 }),
    [drag, move] = useState({ x: 0, y: 0 });
  const size = 256 * 2 ** zoom;
  const home = worldPoint(active, zoom);
  const x = Math.round(home.x - width / 2 + shift.x),
    y = Math.round(
      Math.max(0, Math.min(size - height, home.y - height / 2 + shift.y)),
    );
  const tiles = width ? tileLayout(x, y, width, height, zoom) : [];
  const [failure, fail] = useState("");
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 7 || Math.abs(g.dy) > 7,
        onPanResponderMove: (_, g) => move({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_, g) => {
          pan((prev) => ({
            x: (prev.x - g.dx) % size,
            y: Math.min(
              size - home.y - height / 2,
              Math.max(height / 2 - home.y, prev.y - g.dy),
            ),
          }));
          move({ x: 0, y: 0 });
        },
        onPanResponderTerminate: () => move({ x: 0, y: 0 }),
      }),
    [size, home.y],
  );
  function adjust(delta: number) {
    if (!delta) {
      pan({ x: 0, y: 0 });
      scale(14);
      return;
    }
    if (zoom + delta < 4 || zoom + delta > 18) return;
    scale(zoom + delta);
    pan({ x: shift.x * 2 ** delta, y: shift.y * 2 ** delta });
  }
  return (
    <View
      onLayout={(e) => measure(Math.round(e.nativeEvent.layout.width))}
      style={{
        height,
        borderRadius: 24,
        backgroundColor: c.tint,
        overflow: "hidden",
      }}
    >
      <View style={{ width: "100%", height }} {...responder.panHandlers}>
        <View
          style={{
            width: "100%",
            height,
            transform: [{ translateX: drag.x }, { translateY: drag.y }],
          }}
        >
          {tiles.map(({ uri, left, top }) => (
            <Image
              key={uri}
              accessible={false}
              source={{
                uri,
                headers:
                  Platform.OS === "web"
                    ? undefined
                    : {
                        "User-Agent":
                          "SkillBOX/5.0 (com.skillbox.app; https://github.com/abhinav28birajdar/SkillBOX)",
                      },
              }}
              cachePolicy="memory-disk"
              onError={() => fail(uri)}
              onLoad={() => fail((old) => (old === uri ? "" : old))}
              style={{
                position: "absolute",
                left,
                top,
                width: 256,
                height: 256,
              }}
            />
          ))}
          {rows.map((row) => {
            const p = worldPoint(row, zoom);
            const px =
                p.x - x - Math.round((p.x - x - width / 2) / size) * size,
              py = p.y - y;
            if (px < 0 || px > width || py < 0 || py > height) return null;
            const picked = row.owner === active.owner;
            return (
              <Pressable
                key={row.owner}
                accessibilityLabel={"Show " + row.name}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
                onPress={() => {
                  select(row.owner);
                  pan({ x: 0, y: 0 });
                }}
                style={{
                  position: "absolute",
                  left: px - 22,
                  top: py - 44,
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: picked ? 2 : 1,
                }}
              >
                <Ionicons
                  name="location"
                  size={46}
                  color="#fff"
                  style={{ position: "absolute" }}
                />
                <Ionicons
                  name="location"
                  size={40}
                  color={picked ? "#0065d6" : "#17253b"}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ position: "absolute", top: 30, right: 10, gap: 4 }}>
        {(
          [
            ["add", "Zoom in", 1],
            ["remove", "Zoom out", -1],
            ["locate", "Center venue", 0],
          ] as const
        ).map(([icon, title, delta]) => (
          <Pressable
            key={title}
            accessibilityLabel={title}
            accessibilityRole="button"
            onPress={() => adjust(delta)}
            style={{ backgroundColor: c.card, padding: 8, borderRadius: 16 }}
          >
            <Ionicons name={icon} size={22} color={c.accent} />
          </Pressable>
        ))}
      </View>
      {tiles.some((t) => t.uri === failure) && (
        <Text
          style={{
            position: "absolute",
            left: 10,
            bottom: 32,
            backgroundColor: c.card,
            color: c.ink,
            padding: 4,
          }}
        >
          Map unavailable · Try Open map
        </Text>
      )}
      <Pressable
        accessibilityRole="link"
        onPress={() =>
          void Linking.openURL("https://www.openstreetmap.org/copyright")
        }
        style={{
          position: "absolute",
          bottom: 0,
          right: 0,
          padding: 4,
          paddingHorizontal: 16,
          backgroundColor: "#ffffffee",
          borderTopLeftRadius: 12,
        }}
      >
        <Text style={{ fontSize: c.size.caption, color: "#10385d" }}>
          © OpenStreetMap contributors
        </Text>
      </Pressable>
    </View>
  );
}
