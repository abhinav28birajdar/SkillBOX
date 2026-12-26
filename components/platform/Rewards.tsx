import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";
export function Rewards({
  mode,
}: {
  mode: "Achievements" | "Badges" | "Challenges";
}) {
  const { value, status } = useRows(
    () =>
      read(db.from("awards").select().order("earned_at", { ascending: false })),
    useAuth().user!.id,
  );
  const rows = value || [],
    days = new Set(rows.map((r) => new Date(r.earned_at).toDateString())),
    now = new Date();
  const week = rows.filter(
    (r) => Date.parse(r.earned_at) > Date.now() - 604800000,
  ).length;
  let streak = 0;
  if (!days.has(now.toDateString())) now.setDate(now.getDate() - 1);
  while (days.has(now.toDateString())) {
    streak++;
    now.setDate(now.getDate() - 1);
  }
  const goals: [string, number, number][] =
    mode === "Challenges"
      ? [
          ["Lessons in the last seven days", week, 5],
          ["Consecutive study days", streak, 3],
        ]
      : [
          ["First lesson", rows.length, 1],
          ["Ten lessons", rows.length, 10],
          ["Assessment specialist", rows.filter((r) => r.xp === 25).length, 5],
          ["Study days", days.size, 30],
        ];
  return (
    <Page title={mode}>
      {status}
      {value && (
        <>
          <Panel>
            <Label title>{rows.reduce((a, r) => a + r.xp, 0)} XP</Label>
            <Label>
              {streak} day streak · {days.size} active days
            </Label>
            <Label muted>
              First completions earn 10 XP per lesson or 25 per assessment.
            </Label>
          </Panel>
          {mode === "Achievements" ? (
            <>
              <Action
                label="Badges"
                onPress={() => router.push("/gamification/badges")}
              />
              <Action
                label="Challenges"
                onPress={() => router.push("/gamification/challenges")}
              />
              <Action
                label="Leaderboard"
                onPress={() => router.push("/leaderboard")}
              />
              {!rows.length && <Label>Complete a lesson to earn XP.</Label>}
              {rows.map((r) => (
                <Action
                  key={r.lesson}
                  quiet
                  label={
                    "+" +
                    r.xp +
                    " XP · " +
                    new Date(r.earned_at).toLocaleString()
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/lessons/[id]/video",
                      params: { id: r.lesson },
                    })
                  }
                />
              ))}
            </>
          ) : (
            goals.map(([name, count, target]) => (
              <Panel key={name}>
                <Label title>{name}</Label>
                <Label>
                  {count >= target ? "✓ Earned" : count + " / " + target}
                </Label>
              </Panel>
            ))
          )}
        </>
      )}
    </Page>
  );
}
