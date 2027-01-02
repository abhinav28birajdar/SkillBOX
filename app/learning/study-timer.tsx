import { useState, useEffect, useRef } from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import Svg, { Circle } from "react-native-svg";
import {
  Action,
  Page,
  Panel,
  Label,
  usePalette,
  useRows,
} from "@/components/platform/ui";
import { Filters } from "@/components/platform/DiscoveryCards";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
export default function StudyTimer() {
  const id = useAuth().user!.id;
  const { value, status } = useRows(
    async () =>
      (
        await read(
          db
            .from("preferences")
            .select("daily_minutes")
            .eq("owner", id)
            .maybeSingle(),
        )
      )?.daily_minutes ?? 20,
    id,
  );
  return (
    <Page title="Focus timer">
      {status}
      {value && <Clock key={value} target={value} />}
    </Page>
  );
}
function Clock({ target }: { target: number }) {
  const c = usePalette(),
    [mode, setMode] = useState("Focus"),
    [seconds, remaining] = useState(target * 60),
    [running, start] = useState(false),
    [rounds, complete] = useState(0),
    deadline = useRef(0);
  const length = (s: string) =>
    (s === "Focus" ? target : s === "Short break" ? 5 : 15) * 60;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      const left = Math.ceil((deadline.current - Date.now()) / 1000);
      if (left > 0) {
        remaining(left);
        return;
      }
      clearInterval(timer);
      start(false);
      remaining(
        (mode === "Focus" ? target : mode === "Short break" ? 5 : 15) * 60,
      );
      if (mode === "Focus") complete((n) => n + 1);
    }, 250);
    return () => clearInterval(timer);
  }, [mode, running, target]);
  return (
    <>
      <Filters
        options={["Focus", "Short break", "Long break"]}
        selected={mode}
        onSelect={(s) => {
          start(false);
          setMode(s);
          remaining(length(s));
        }}
      />
      <Panel>
        <View
          style={{
            width: 238,
            height: 238,
            alignSelf: "center",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Svg
            width={238}
            height={238}
            style={{ position: "absolute" }}
            viewBox="0 0 238 238"
          >
            <Circle
              cx={119}
              cy={119}
              r={106}
              stroke={c.tint}
              strokeWidth={14}
              fill="none"
            />
            <Circle
              cx={119}
              cy={119}
              r={106}
              stroke={c.accent}
              strokeWidth={14}
              fill="none"
              strokeDasharray={[2 * Math.PI * 106, 2 * Math.PI * 106]}
              strokeDashoffset={
                2 * Math.PI * 106 * (1 - seconds / length(mode))
              }
              strokeLinecap="round"
              transform="rotate(-90 119 119)"
            />
          </Svg>
          <Label muted>{mode}</Label>
          <Text
            style={{ fontSize: c.size.page, fontFamily: c.title, color: c.ink }}
          >
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </Text>
        </View>
        <Action
          label={
            running ? "Pause" : seconds === length(mode) ? "Start" : "Resume"
          }
          onPress={() => {
            if (!running) deadline.current = Date.now() + seconds * 1000;
            start(!running);
          }}
        />
        <Action
          quiet
          label="Reset"
          onPress={() => {
            start(false);
            remaining(length(mode));
          }}
        />
        <Label muted>
          Focus sessions completed since opening this timer · {rounds}
        </Label>
      </Panel>
      <Action
        quiet
        label="Edit daily target"
        onPress={() => router.push("/settings/preferences")}
      />
      <Action
        quiet
        label="Study reminders"
        onPress={() => router.push("/notifications/reminders")}
      />
    </>
  );
}
