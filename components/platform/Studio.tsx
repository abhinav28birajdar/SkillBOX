import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
  usePalette,
} from "@/components/platform/ui";
import { View, Text } from "react-native";
import Svg, { Circle, Rect, Path } from "react-native-svg";
import { z } from "zod";
const schema = z.object({
  detail: z.string().max(1000),
  accent: z.enum(["#4843cd", "#b62256", "#067958"]),
  round: z.boolean(),
  speed: z.number().min(1).max(100),
  angle: z.number().min(1).max(89),
});
export function Studio({
  kind,
}: {
  kind: "mind-map" | "design" | "simulation";
}) {
  const c = usePalette();
  const [title, name] = useState(""),
    [work, set] = useState<z.infer<typeof schema>>({
      detail: "",
      accent: "#4843cd",
      round: true,
      speed: 20,
      angle: 45,
    }),
    [editing, edit] = useState("");
  const { value, status, refresh } = useRows(
    () =>
      read(
        db
          .from("study_items")
          .select()
          .eq("kind", kind)
          .order("created_at", { ascending: false }),
      ),
    kind + useAuth().user!.id,
  );
  const { detail, accent, round, speed, angle } = work,
    radians = (angle * Math.PI) / 180,
    height = (speed * Math.sin(radians)) ** 2 / 19.62,
    range = (speed ** 2 * Math.sin(2 * radians)) / 9.81,
    scale = Math.min(280 / range, 135 / height);
  return (
    <Page
      title={
        kind === "design"
          ? "Design studio"
          : kind === "simulation"
            ? "Projectile lab"
            : "Mind maps"
      }
    >
      <Panel>
        <Field
          label={kind === "mind-map" ? "Central idea" : "Project name"}
          value={title}
          maxLength={120}
          onChangeText={name}
        />
        {kind === "simulation" ? (
          <>
            <Label>
              Ideal flight over level ground, without air resistance.
            </Label>
            {(["speed", "angle"] as const).map((k) => (
              <Field
                key={k}
                label={
                  k === "speed"
                    ? "Launch speed (1–100 m/s)"
                    : "Angle (1–89 degrees)"
                }
                value={String(work[k] || "")}
                keyboardType="number-pad"
                onChangeText={(s) => {
                  if (/^\d{0,3}$/.test(s)) set({ ...work, [k]: Number(s) });
                }}
              />
            ))}
            {schema.safeParse(work).success ? (
              <>
                <Svg viewBox="0 0 300 160" height={175}>
                  <Path
                    d={
                      "M10 150 Q " +
                      (10 + (range * scale) / 2) +
                      " " +
                      (150 - 2 * height * scale) +
                      " " +
                      (10 + range * scale) +
                      " 150"
                    }
                    fill="none"
                    stroke={accent}
                    strokeWidth={4}
                  />
                </Svg>
                <Label>
                  Maximum height {height.toFixed(2)} m · Range{" "}
                  {range.toFixed(2)} m
                </Label>
              </>
            ) : (
              <Label>Enter a valid speed and angle.</Label>
            )}
          </>
        ) : (
          <Field
            label={
              kind === "design" ? "Poster caption" : "Branches, one per line"
            }
            multiline
            value={detail}
            maxLength={1000}
            onChangeText={(s) => set({ ...work, detail: s })}
          />
        )}
        {kind === "design" && (
          <>
            <View
              style={{ backgroundColor: accent, padding: 24, borderRadius: 16 }}
            >
              <Svg height={100} viewBox="0 0 100 100">
                {round ? (
                  <Circle cx={50} cy={50} r={44} fill="white" />
                ) : (
                  <Rect x={6} y={6} width={88} height={88} fill="white" />
                )}
              </Svg>
              <Text
                style={{
                  fontSize: c.size.page,
                  fontFamily: c.bold,
                  color: "white",
                }}
              >
                {title}
              </Text>
              <Text
                style={{
                  fontSize: c.size.body,
                  fontFamily: c.body,
                  color: "white",
                }}
              >
                {detail}
              </Text>
            </View>
            <Action
              quiet
              label="Switch shape"
              onPress={() => set({ ...work, round: !round })}
            />
          </>
        )}
        {kind === "mind-map" && (
          <>
            <Label title>{title}</Label>
            {detail
              .split("\n")
              .filter(Boolean)
              .map((branch, i) => (
                <View
                  key={i}
                  style={{
                    borderLeftWidth: 4,
                    borderColor: accent,
                    padding: 8,
                    marginLeft: 16,
                  }}
                >
                  <Label>↳ {branch}</Label>
                </View>
              ))}
          </>
        )}
        <Action
          quiet
          label="Cycle color"
          onPress={() =>
            set({
              ...work,
              accent:
                accent === "#4843cd"
                  ? "#b62256"
                  : accent === "#b62256"
                    ? "#067958"
                    : "#4843cd",
            })
          }
        />
        <Action
          label={editing ? "Save changes" : "Save project"}
          disabled={!title.trim() || !schema.safeParse(work).success}
          onPress={async () => {
            const patch = { title, body: JSON.stringify(work) };
            const saved = await read(
              (editing
                ? db.from("study_items").update(patch).eq("id", editing)
                : db.from("study_items").insert({ ...patch, kind })
              )
                .select()
                .single(),
            );
            edit(saved.id);
            refresh();
          }}
        />
        {!!editing && (
          <Action
            quiet
            label="Start a copy"
            onPress={() => {
              edit("");
              name("");
            }}
          />
        )}
      </Panel>
      {status}
      {value?.length === 0 && <Label>No saved projects.</Label>}
      {value?.map((v) => (
        <Panel key={v.id}>
          <Action
            label={"Open · " + v.title}
            onPress={() => {
              const parsed = schema.parse(JSON.parse(v.body));
              edit(v.id);
              name(v.title);
              set(parsed);
            }}
          />
          <Action
            quiet
            label="Delete"
            onPress={async () => {
              await read(
                db
                  .from("study_items")
                  .delete()
                  .eq("id", v.id)
                  .select()
                  .single(),
              );
              if (editing === v.id) edit("");
              refresh();
            }}
          />
        </Panel>
      ))}
    </Page>
  );
}
