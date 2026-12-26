import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
} from "@/components/platform/ui";
export default function Practice() {
  const { value, status, refresh } = useRows(
    async () => ({
      cards: await read(
        db
          .from("study_items")
          .select("id,title,body")
          .eq("kind", "flashcard")
          .order("id")
          .limit(30),
      ),
      history: await read(
        db
          .from("study_items")
          .select()
          .eq("kind", "practice")
          .order("created_at", { ascending: false })
          .limit(10),
      ),
    }),
    useAuth().user!.id,
  );
  const [deck, start] = useState<{ id: string; title: string; body: string }[]>(
      [],
    ),
    [index, next] = useState(0),
    [input, type] = useState(""),
    [score, count] = useState(0),
    [revealed, reveal] = useState(false);
  const card = deck[index],
    correct =
      card && input.trim().toLowerCase() === card.body.trim().toLowerCase();
  return (
    <Page title="Practice test">
      {status}
      {card ? (
        <Panel>
          <Label>
            Card {index + 1} of {deck.length}
          </Label>
          <Label title>{card.title}</Label>
          <Field
            label="Answer"
            value={input}
            editable={!revealed}
            onChangeText={type}
          />
          {revealed ? (
            <>
              <Label>
                {correct ? "Correct" : "Expected answer · " + card.body}
              </Label>
              <Action
                label={index + 1 === deck.length ? "Save result" : "Next"}
                onPress={async () => {
                  const total = score + Number(correct);
                  if (index + 1 === deck.length) {
                    await read(
                      db.from("study_items").insert({
                        kind: "practice",
                        title: "Flashcard practice",
                        body: total + " / " + deck.length,
                      }),
                    );
                    start([]);
                    refresh();
                  } else {
                    next(index + 1);
                    count(total);
                  }
                  type("");
                  reveal(false);
                }}
              />
            </>
          ) : (
            <Action
              label="Check"
              disabled={!input.trim()}
              onPress={() => reveal(true)}
            />
          )}
        </Panel>
      ) : (
        value && (
          <Panel>
            <Label>
              Practice up to 30 saved flashcards. Answers must match except for
              capitalization and surrounding spaces.
            </Label>
            <Action
              label={"Start · " + value.cards.length + " cards"}
              disabled={!value.cards.length}
              onPress={() => {
                next(0);
                count(0);
                start(value.cards);
              }}
            />
            <Action
              label="Manage cards"
              quiet
              onPress={() => router.push("/learning/flashcards")}
            />
            {value.history.map((h) => (
              <Label key={h.id}>
                {new Date(h.created_at).toLocaleString()} · {h.body}
              </Label>
            ))}
          </Panel>
        )
      )}
    </Page>
  );
}
