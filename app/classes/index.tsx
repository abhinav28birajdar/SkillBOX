import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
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
  const { course, session } = useLocalSearchParams<{
      course?: string;
      session?: string;
    }>(),
    { user } = useAuth();
  const [past, toggle] = useState(false),
    [selected, pick] = useState(""),
    [change, edit] = useState(""),
    [cancel, confirm] = useState("");
  const [title, set] = useState(""),
    [date, when] = useState(""),
    [capacity, size] = useState("");
  const { value, status, refresh } = useRows(
    async () => {
      const query = db.from("live_sessions").select("*").order("scheduled_at");
      if (session) query.eq("id", session);
      else if (past) query.lte("scheduled_at", new Date().toISOString());
      else query.gt("scheduled_at", new Date().toISOString());
      const sessions = await read(course ? query.eq("course", course) : query);
      const reservations = !sessions.length
        ? []
        : await read(
            db
              .from("reservations")
              .select("*")
              .in(
                "session_id",
                sessions.map((s) => s.id),
              ),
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
    [course, session, past].join(":"),
    "live_sessions",
    course ? "course=eq." + course : undefined,
  );
  return (
    <Page title="Live classes">
      {status}
      <Label muted>
        Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}.
        Reservations include an inbox reminder up to 15 minutes before class.
      </Label>
      {!session && (
        <Action
          quiet
          label={past ? "Show upcoming classes" : "Show past classes"}
          onPress={() => toggle(!past)}
        />
      )}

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
              if (
                !title.trim() ||
                !Number.isInteger(Number(capacity)) ||
                +capacity < 1 ||
                +capacity > 500
              )
                throw Error("Enter a title and between 1 and 500 seats.");
              if (
                !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date) ||
                !(Date.parse(date) > Date.now())
              )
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
              toggle(false);
              when("");
            }}
          />
        </Panel>
      )}
      {value?.sessions.length === 0 && <Label>No scheduled classes.</Label>}
      {value?.sessions.map((s) => {
        const roster = value.reservations.filter((b) => b.session_id === s.id);
        const r = roster.find((b) => b.student === user!.id);
        return (
          <Panel key={s.id}>
            <Label title>{s.title}</Label>
            {session ? (
              <Action
                quiet
                label="Go to course"
                onPress={() =>
                  router.push({
                    pathname: "/courses/[id]",
                    params: { id: s.course },
                  })
                }
              />
            ) : (
              <Action
                quiet
                label="Class details"
                onPress={() =>
                  router.push({
                    pathname: "/classes/[id]",
                    params: { id: s.id },
                  })
                }
              />
            )}
            {value.owns(s.course) && (
              <Label>
                {roster.length} reserved · {s.capacity - roster.length}{" "}
                remaining
              </Label>
            )}
            <Label>
              {new Date(s.scheduled_at).toLocaleString()} · {s.capacity} seats
            </Label>
            {s.cancelled ? (
              <Label>Cancelled</Label>
            ) : Date.parse(s.scheduled_at) <= Date.now() ? (
              <>
                <Label>Start time passed</Label>
                {value.owns(s.course)
                  ? roster.map((member) => (
                      <Panel key={member.id}>
                        <Label>
                          Learner {member.student.slice(0, 8)} ·{" "}
                          {member.attended === null
                            ? "Unmarked"
                            : member.attended
                              ? "Present"
                              : "Absent"}
                        </Label>
                        <Action
                          quiet
                          label={
                            member.attended ? "Mark absent" : "Mark present"
                          }
                          onPress={async () => {
                            await read(
                              db
                                .from("reservations")
                                .update({ attended: !member.attended })
                                .eq("id", member.id)
                                .select()
                                .single(),
                            );
                            refresh();
                          }}
                        />
                      </Panel>
                    ))
                  : r && (
                      <Label>
                        {r.attended === null
                          ? "Attendance pending"
                          : r.attended
                            ? "Present"
                            : "Absent"}
                      </Label>
                    )}
              </>
            ) : value.owns(s.course) ? (
              <>
                {selected === s.id ? (
                  <>
                    <Field
                      label="New local start (YYYY-MM-DDTHH:mm)"
                      value={change}
                      onChangeText={edit}
                    />
                    <Action
                      label="Confirm reschedule"
                      onPress={async () => {
                        if (
                          !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(change) ||
                          !(Date.parse(change) > Date.now())
                        )
                          throw Error("Enter a future date and time.");
                        await read(
                          db
                            .from("live_sessions")
                            .update({
                              scheduled_at: new Date(change).toISOString(),
                            })
                            .eq("id", s.id)
                            .eq("scheduled_at", s.scheduled_at)
                            .select()
                            .single(),
                        );
                        pick("");
                        refresh();
                      }}
                    />
                  </>
                ) : (
                  <Action
                    quiet
                    label="Reschedule"
                    onPress={() => {
                      pick(s.id);
                      edit("");
                    }}
                  />
                )}
                <Action
                  label={
                    cancel === s.id ? "Confirm cancellation" : "Cancel class"
                  }
                  onPress={async () => {
                    if (cancel !== s.id) {
                      confirm(s.id);
                      return;
                    }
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
              </>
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
