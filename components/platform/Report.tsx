import { useState } from "react";
import { db, read } from "@/lib/client";
import { Action, Label, Field } from "./ui";
export function Report({
  area,
  item,
}: {
  area: "group" | "forum" | "message";
  item: string;
}) {
  const [open, show] = useState(false),
    [reason, set] = useState(""),
    [ticket, receipt] = useState("");
  if (ticket) return <Label>Report received · {ticket}</Label>;
  return open ? (
    <>
      <Field
        label={
          area === "message"
            ? "Why are you reporting this message? Moderators will see its text."
            : "Why are you reporting this post?"
        }
        value={reason}
        onChangeText={set}
        maxLength={1500}
        multiline
      />
      <Action
        label="Submit report"
        disabled={reason.trim().length < 3}
        onPress={async () =>
          receipt(await read(db.rpc("report_content", { area, item, reason })))
        }
      />
      <Action quiet label="Cancel report" onPress={() => show(false)} />
    </>
  ) : (
    <Action
      quiet
      label={area === "message" ? "Report message" : "Report post"}
      onPress={() => show(true)}
    />
  );
}
