import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { Pressable, View, Text, ScrollView, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Rect, G } from "react-native-svg";
import { usePalette } from "./ui";
import type { Row } from "@/types/skillbox";

type Icon = keyof typeof Ionicons.glyphMap;
export function Tools({
  items,
}: {
  items: readonly (readonly [Icon, string, Href])[];
}) {
  const c = usePalette();
  return (
    <View style={{ flexDirection: "row", gap: 9, flexWrap: "wrap" }}>
      {items.map(([icon, label, href], i) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push(href)}
          style={({ pressed }) => ({
            flex: 1,
            minWidth: c.scale > 1 ? 116 : 84,
            borderRadius: 23,
            opacity: pressed ? 0.72 : 1,
            paddingHorizontal: 6,
            paddingVertical: 14,
            alignItems: "center",
            gap: 8,
            backgroundColor: [c.tint, c.gold, c.card][i % 3],
          })}
        >
          <Ionicons
            name={icon}
            color={i % 3 === 1 ? "#102749" : c.ink}
            size={25}
          />
          <Text
            style={{
              color: i % 3 === 1 ? "#102749" : c.ink,
              fontFamily: c.bold,
              fontSize: 13 * c.scale,
              textAlign: "center",
            }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Filters({
  options,
  selected,
  onSelect,
}: {
  options: readonly string[];
  selected: string;
  onSelect: (s: string) => void;
}) {
  const c = usePalette();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
    >
      {options.map((k) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === k }}
          onPress={() => onSelect(k)}
          style={({ pressed }) => ({
            opacity: pressed ? 0.7 : 1,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: k === selected ? c.fill : c.card,
            borderWidth: 1,
            borderColor: k === selected ? c.fill : c.line,
            paddingHorizontal: 15,
            borderRadius: 32,
            minHeight: 44,
            gap: 6,
          })}
        >
          {k === selected && (
            <Ionicons
              name="checkmark"
              size={16}
              color={c.dark ? c.onFill : c.gold}
            />
          )}
          <Text
            style={{
              fontFamily: c.bold,
              fontSize: 14 * c.scale,
              color: k === selected ? c.onFill : c.ink,
            }}
          >
            {k}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
export function SearchBox({
  label,
  value,
  change,
  submit,
  placeholder,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  submit: () => void;
  placeholder: string;
}) {
  const c = usePalette();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 32,
        borderColor: c.line,
        borderWidth: 1,
        backgroundColor: c.card,
        padding: 5,
        gap: 10,
        paddingLeft: 16,
      }}
    >
      <Ionicons size={21} name="search-outline" color={c.muted} />
      <TextInput
        autoCapitalize="none"
        maxLength={80}
        accessibilityLabel={label}
        returnKeyType="search"
        value={value}
        onChangeText={change}
        onSubmitEditing={submit}
        style={{
          minWidth: 0,
          flex: 1,
          paddingVertical: 10,
          fontSize: 16 * c.scale,
          fontFamily: c.body,
          color: c.ink,
        }}
        placeholderTextColor={c.muted}
        placeholder={placeholder}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search"
        onPress={submit}
        style={{ padding: 12, borderRadius: 25, backgroundColor: c.fill }}
      >
        <Ionicons name="arrow-forward" size={21} color={c.onFill} />
      </Pressable>
    </View>
  );
}

export function FocusCard({
  lesson,
  title,
  seconds,
  completed,
}: {
  lesson?: string;
  title?: string;
  seconds?: number;
  completed?: boolean;
}) {
  const c = usePalette();
  const next = lesson && !completed,
    action = next
      ? "Resume lesson"
      : lesson
        ? "My Learning"
        : "Explore courses";
  const mins = Math.floor((seconds || 0) / 60),
    secs = String((seconds || 0) % 60).padStart(2, "0");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action}
      onPress={() =>
        next
          ? router.push({
              pathname: "/lessons/[id]/video",
              params: { id: lesson },
            })
          : router.push(lesson ? "/learning" : "/explore")
      }
    >
      <LinearGradient
        colors={["#0044a0", "#0083ff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 29, overflow: "hidden", padding: 21, gap: 12 }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 0,
            right: 0,
            width: "47%",
            height: "100%",
          }}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 156 186"
            preserveAspectRatio="xMaxYMax meet"
          >
            <Circle cx="120" cy="114" r="73" fill="#b8e4ff" />
            <Circle cx="111" cy="85" r="46" fill="#ffda75" />
            <Path d="M15 192Q11 144 88 112T198 110V193" fill="#64aaff" />
            <Path
              d="M40 193L105 100L120 100L77 193 M109 193L135 100L147 100L147 193"
              fill="#d7ecff"
            />
            <Path
              d="M91 104V32L145 43L92 65Z"
              strokeWidth="4"
              stroke="#093064"
              fill="#ffb38b"
            />
            <Path
              d="M55 73q0 12 10 12q-10 0-10 12q0-12-10-12q10 0 10-12M138 12q0 9 8 9q-8 0-8 9q0-9-8-9q8 0 8-9"
              fill="#fff5c0"
            />
          </Svg>
        </View>
        <Text
          style={{
            fontFamily: c.bold,
            fontSize: 12 * c.scale,
            letterSpacing: 1.1,
            color: "#e2efff",
          }}
        >
          {next
            ? "CONTINUE LEARNING"
            : lesson
              ? "LESSON COMPLETE"
              : "YOUR NEXT STEP"}
        </Text>
        <Text
          numberOfLines={3}
          style={{
            maxWidth: "66%",
            fontFamily: c.title,
            color: "#ffffff",
            fontSize: 26 * c.scale,
            letterSpacing: -0.7,
            lineHeight: 31 * c.scale,
          }}
        >
          {next
            ? title || "Continue learning"
            : lesson
              ? "Keep learning"
              : "Find your next skill"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: c.gold,
            borderRadius: 26,
            alignSelf: "flex-start",
            maxWidth: "80%",
            minHeight: 44,
            paddingHorizontal: 15,
            paddingVertical: 9,
          }}
        >
          <Ionicons
            name={next ? "play" : "arrow-forward"}
            size={16}
            color="#102749"
          />
          <Text
            style={{
              fontSize: 14 * c.scale,
              color: "#102749",
              fontFamily: c.bold,
              flexShrink: 1,
            }}
          >
            {next && seconds ? "Resume · " + mins + ":" + secs : action}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export function CourseCard({
  course,
  completed,
  manage,
}: {
  course: Row<"courses">;
  completed?: boolean;
  manage: boolean;
}) {
  const c = usePalette(),
    draft = course.status === "draft";
  const seed = [...course.title].reduce((a, v) => a + v.charCodeAt(0), 0) % 3;
  return (
    <View
      style={{
        borderRadius: 27,
        overflow: "hidden",
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      <View
        style={{
          height: 125,
          backgroundColor: ["#d4e9ff", "#ffdf92", "#dcdaf6"][seed],
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 350 125"
          preserveAspectRatio="xMaxYMid slice"
        >
          <Circle
            cx="290"
            cy="80"
            r="112"
            fill={["#98c8ff", "#f9bf76", "#bcb8ea"][seed]}
          />
          <Path
            d="M-10 78 C72 32 135 169 238 60 S360 91 400 28"
            stroke="#fffbe8"
            fill="none"
            strokeWidth="2.6"
            strokeDasharray="6 7"
          />
          <G transform="translate(236,1) rotate(12 40 60)">
            <Rect x="1" y="13" width="79" height="102" rx="9" fill="#153363" />
            <Rect
              x="7"
              y="9"
              width="79"
              height="102"
              rx="9"
              stroke="#153363"
              strokeWidth="3"
              fill="#fffbed"
            />
            <Path
              d="M26 35H65M26 46H53M26 85H65"
              strokeWidth="4"
              stroke="#153363"
              strokeLinecap="round"
            />
            <Circle cx="45" cy="70" r="12" fill="#feb451" />
            <Circle cx="59" cy="70" r="12" fill="#0083ff" opacity=".9" />
          </G>
          <Path
            d="M179 69l14-33 20-11 3 24-16 32-21-12z"
            fill="#ffb269"
            stroke="#153363"
            strokeWidth="3"
          />
          <Path d="M209 82L183 127 164 116 185 69Z" fill="#153363" />
        </Svg>
        <View
          style={{
            position: "absolute",
            top: 14,
            left: 15,
            backgroundColor: "#fffdf5",
            borderRadius: 20,
            paddingHorizontal: 13,
            paddingVertical: 7,
          }}
        >
          <Text
            style={{
              fontFamily: c.bold,
              fontSize: 13 * c.scale,
              color: "#102749",
            }}
          >
            {manage
              ? course.status
              : completed === undefined
                ? "Free"
                : completed
                  ? "✓ Completed"
                  : "In progress"}
          </Text>
        </View>
      </View>
      <View style={{ padding: 19, gap: 7 }}>
        <Text
          style={{
            fontFamily: c.bold,
            fontSize: 13 * c.scale,
            color: c.accent,
          }}
        >
          {[course.category, course.difficulty, course.language]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        <Text
          style={{
            fontFamily: c.title,
            fontSize: 24 * c.scale,
            letterSpacing: -0.5,
            color: c.ink,
          }}
        >
          {course.title}
        </Text>
        {!!course.description && (
          <Text
            numberOfLines={3}
            style={{
              fontFamily: c.body,
              fontSize: 15 * c.scale,
              lineHeight: 22 * c.scale,
              color: c.muted,
            }}
          >
            {course.description}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={draft ? "Continue draft" : "View course"}
          onPress={() =>
            router.push(
              draft
                ? {
                    pathname: "/instructor/courses/create",
                    params: { id: course.id },
                  }
                : { pathname: "/courses/[id]", params: { id: course.id } },
            )
          }
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: pressed ? 0.6 : 1,
            minHeight: 45,
          })}
        >
          <Text
            style={{
              fontFamily: c.bold,
              color: c.accent,
              fontSize: 16 * c.scale,
            }}
          >
            {draft ? "Continue draft" : "View course"}
          </Text>
          <Ionicons name="arrow-forward-circle" size={34} color={c.accent} />
        </Pressable>
      </View>
    </View>
  );
}
