import { useState } from "react";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Label,
  Field,
  Action,
  useRows,
} from "@/components/platform/ui";
import type { Row } from "@/types/skillbox";
export default function Queue() {
  const { value, status, refresh } = useRows(async () => {
    const tickets = await read(
      db
        .from("tickets")
        .select("*")
        .eq("status", "open")
        .order("created_at")
        .limit(50),
    );
    const reports = tickets.length
      ? await read(
          db
            .from("content_reports")
            .select("*")
            .in(
              "ticket",
              tickets.map((t) => t.id),
            ),
        )
      : [];
    return tickets.map((t) => ({
      ...t,
      report: reports.find((r) => r.ticket === t.id),
    }));
  }, "queue");

  return (
    <Page title="Support and reports">
      {status}
      {value?.length === 0 && <Label>No open requests.</Label>}
      {value?.map((t) => (
        <Decision key={t.id} t={t} refresh={refresh} />
      ))}
    </Page>
  );
}
function Decision({
  t,
  refresh,
}: {
  t: Row<"tickets"> & { report?: Row<"content_reports"> };
  refresh: () => void;
}) {
  const [reason, set] = useState(""),
    [confirmation, confirm] = useState("");
  return (
    <Panel>
      <Label title>{t.category}</Label>
      <Label>{t.body}</Label>
      <Label muted>{t.id}</Label>
      {t.report && (
        <>
          <Label title>Reported {t.report.source} content</Label>
          <Label>{t.report.snapshot}</Label>
          <Action
            label={
              confirmation === "remove"
                ? "Confirm removal and resolve"
                : "Remove content"
            }
            onPress={async () => {
              if (reason.trim().length < 3)
                throw Error("Explain the decision first.");
              if (confirmation !== "remove") return confirm("remove");
              await read(
                db.rpc("review_content", { report: t.id, explanation: reason }),
              );
              refresh();
            }}
          />
        </>
      )}
      <Field
        label="Decision reason"
        maxLength={500}
        value={reason}
        onChangeText={(s) => {
          set(s);
          confirm("");
        }}
      />
      {["resolved", "dismissed"].map((resolution) => (
        <Action
          key={resolution}
          label={
            (confirmation === resolution + t.id ? "Confirm " : "Mark ") +
            resolution
          }
          onPress={async () => {
            if (reason.trim().length < 3)
              throw Error("Explain the decision first.");
            if (confirmation !== resolution + t.id)
              return confirm(resolution + t.id);
            await read(
              db.rpc("handle_ticket", {
                ticket: t.id,
                resolution,
                explanation: reason,
              }),
            );
            confirm("");
            set("");
            refresh();
          }}
        />
      ))}
    </Panel>
  );
}
