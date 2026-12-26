import { useState } from "react";
import { db, read } from "@/lib/client";
import { Action, Field, Label } from "./ui";
export function Due({
  lesson,
  deadline,
  refresh,
}: {
  lesson: string;
  deadline: string | null;
  refresh: () => void;
}) {
  const [date, when] = useState("");
  return (
    <>
      <Label>
        {deadline
          ? "Due " + new Date(deadline).toLocaleString()
          : "No deadline"}
      </Label>
      <Field
        label="Local deadline (YYYY-MM-DDTHH:mm)"
        value={date}
        onChangeText={when}
      />
      <Action
        quiet
        label="Set deadline"
        onPress={async () => {
          if (
            !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date) ||
            !(Date.parse(date) > Date.now())
          )
            throw Error("Enter a future date and time.");
          await read(
            db
              .from("lessons")
              .update({ deadline: new Date(date).toISOString() })
              .eq("id", lesson)
              .select()
              .single(),
          );
          when("");
          refresh();
        }}
      />
      {deadline && (
        <Action
          quiet
          label="Remove deadline"
          onPress={async () => {
            await read(
              db
                .from("lessons")
                .update({ deadline: null })
                .eq("id", lesson)
                .select()
                .single(),
            );
            refresh();
          }}
        />
      )}
    </>
  );
}
