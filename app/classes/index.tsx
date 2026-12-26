import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Field,
  Label,
  Action,
  useRows,
} from "@/components/platform/ui";
export default function Classes() {
  const { course } = useLocalSearchParams<{ course?: string }>(),
    { user } = useAuth();
  const [title, set] = useState(""),
    [date, when] = useState(""),
    [capacity, size] = useState("");
  const { value, status, refresh } = useRows(
    async () => {
      const query = db.from("live_sessions").select("*").order("scheduled_at");
      const sessions = await read(course ? query.eq("course", course) : query);
      const reservations = await read(
        db.from("reservations").select("*").eq("student", user!.id),
      );
      const teaching = await read(
        db.from("courses").select("id").eq("teacher", user!.id),
      );
      return {
        sessions,
        reservations,
        owns: (id: string) => teaching.some((t) => t.id === id),
      };
    },
    course || "all",
    course ? "live_sessions" : undefined,
    course ? "course=eq." + course : undefined,
  );
  return (
    <Page title="Live classes">
      {status}
      {value && course && value.owns(course) && (
        <Panel>
          <Field label="Class title" value={title} onChangeText={set} />
          <Field
            label="Local start (YYYY-MM-DDTHH:mm)"
            value={date}
            onChangeText={when}
          />
          <Field
            label="Seats"
            keyboardType="number-pad"
            value={capacity}
            onChangeText={size}
          />
          <Action
            label="Schedule"
            onPress={async () => {
              if (!(Date.parse(date) > Date.now()))
                throw Error("Select a future date and time.");
              await read(
                db.from("live_sessions").insert({
                  title,
                  course,
                  scheduled_at: new Date(date).toISOString(),
                  capacity: Number(capacity),
                }),
              );
              refresh();
              set("");
              when("");
            }}
          />
        </Panel>
      )}
      {value?.sessions.length === 0 && <Label>No scheduled classes.</Label>}
      {value?.sessions.map((s) => {
        const r = value.reservations.find((b) => b.session_id === s.id);
        return (
          <Panel key={s.id}>
            <Label title>{s.title}</Label>
            <Label>
              {new Date(s.scheduled_at).toLocaleString()} · {s.capacity} seats
            </Label>
            {s.cancelled ? (
              <Label>Cancelled</Label>
            ) : Date.parse(s.scheduled_at) <= Date.now() ? (
              <Label>Start time passed</Label>
            ) : value.owns(s.course) ? (
              <Action
                label="Cancel class"
                onPress={async () => {
                  await read(
                    db
                      .from("live_sessions")
                      .update({ cancelled: true })
                      .eq("id", s.id)
                      .select()
                      .single(),
                  );
                  refresh();
                }}
              />
            ) : r ? (
              <>
                <Label>Reservation {r.id}</Label>
                <Action
                  label="Cancel reservation"
                  onPress={async () => {
                    await read(
                      db
                        .from("reservations")
                        .delete()
                        .eq("id", r.id)
                        .select()
                        .single(),
                    );
                    refresh();
                  }}
                />
              </>
            ) : (
              <Action
                label="Reserve"
                onPress={async () => {
                  await read(db.rpc("reserve", { sid: s.id }));
                  refresh();
                }}
              />
            )}
            <Label muted>Video conferencing is unavailable.</Label>
          </Panel>
        );
      })}
    </Page>
  );
}
