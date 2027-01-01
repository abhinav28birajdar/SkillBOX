import { TopicShelf } from "@/components/platform/TopicShelf";
import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import {
  Page,
  Panel,
  Label,
  Action,
  Field,
  useRows,
} from "@/components/platform/ui";
import { db, read } from "@/lib/client";
import type { Row } from "@/types/skillbox";
export default function Preferences() {
  const { user } = useAuth();
  const { status, value } = useRows(
    () =>
      read(
        db.from("preferences").select("*").eq("owner", user!.id).maybeSingle(),
      ),
    user!.id,
  );
  return (
    <Page title="Learning preferences">
      {status}
      {value !== undefined && <Plan prefs={value} />}
    </Page>
  );
}
function Plan({ prefs }: { prefs: Row<"preferences"> | null }) {
  const { user, refresh } = useAuth(),
    [minutes, setMinutes] = useState(String(prefs?.daily_minutes ?? 20)),
    [language, setLanguage] = useState(prefs?.preferred_language ?? ""),
    [interests, setInterests] = useState(user!.interests),
    [skills, setSkills] = useState(user!.skills),
    [level, choose] = useState(user!.level),
    [goals, write] = useState(user!.goals),
    [saved, show] = useState(false);
  if (saved)
    return (
      <Panel>
        <Label title>Setup complete</Label>
        <Label>
          Your daily target is {minutes} minutes. You can change this plan at
          any time.
        </Label>
        <Action
          label="Choose notifications"
          onPress={() => {
            refresh();
            router.replace("/settings/notifications");
          }}
        />
        <Action
          quiet
          label="Go to Home"
          onPress={() => {
            refresh();
            router.replace("/home");
          }}
        />
      </Panel>
    );
  return (
    <>
      <Panel>
        <Label title>What would you like to learn?</Label>
        <TopicShelf
          heading=""
          choose={([name]) =>
            setInterests((prev) => {
              const list = prev
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean);
              const match = (item: string) =>
                item.toLowerCase() === name.toLowerCase();
              const next = (
                list.some(match)
                  ? list.filter((x) => !match(x))
                  : [...list, name]
              ).join(", ");
              return next.length <= 500 ? next : prev;
            })
          }
        />
        <Field
          label="Interests, separated by commas"
          value={interests}
          onChangeText={setInterests}
          maxLength={500}
        />
        <Field
          label="Skills to learn"
          value={skills}
          onChangeText={setSkills}
          maxLength={500}
        />
        <Label title>Skill level</Label>
        {["Beginner", "Intermediate", "Advanced"].map((k) => (
          <Action
            key={k}
            selected={level === k}
            quiet={level !== k}
            label={k}
            onPress={() => choose(k)}
          />
        ))}
      </Panel>
      <Panel>
        <Label title>Your study plan</Label>
        <Field
          label="Learning goals"
          multiline
          value={goals}
          onChangeText={write}
          maxLength={500}
        />
        <Field
          label="Daily target in minutes"
          keyboardType="number-pad"
          value={minutes}
          onChangeText={setMinutes}
        />
        <Field
          label="Preferred course language"
          value={language}
          onChangeText={setLanguage}
          maxLength={48}
        />
        <Action
          label="Save preferences"
          onPress={async () => {
            if (!/^\d{1,3}$/.test(minutes) || +minutes < 5 || +minutes > 240)
              throw Error("Choose 5 to 240 minutes.");
            const owner = user!.id;
            await read(
              db
                .from("preferences")
                .upsert({
                  owner,
                  daily_minutes: +minutes,
                  preferred_language: language.trim(),
                })
                .select()
                .single(),
            );
            await read(
              db
                .from("profiles")
                .update({ interests, skills, goals, level })
                .eq("id", owner)
                .select()
                .single(),
            );
            show(true);
          }}
        />
      </Panel>
    </>
  );
}
