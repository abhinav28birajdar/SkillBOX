import { router, useLocalSearchParams } from "expo-router";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";
export default function Checkout() {
  const { course } = useLocalSearchParams<{ course?: string }>();
  const { value, status } = useRows(
    async () =>
      course
        ? read(
            db
              .from("courses")
              .select()
              .eq("id", course)
              .eq("status", "published")
              .single(),
          )
        : null,
    course || "",
  );
  return (
    <Page title="Confirm enrollment">
      {status}
      {value && (
        <Panel>
          <Label title>{value.title}</Label>
          <Label>{value.description}</Label>
          {value.price === 0 ? (
            <>
              <Label>Free · No payment required</Label>
              <Action
                label="Confirm free enrollment"
                onPress={async () => {
                  await read(db.rpc("enroll", { cid: value.id }));
                  router.replace({
                    pathname: "/courses/[id]",
                    params: { id: value.id },
                  });
                }}
              />
            </>
          ) : (
            <Label>Paid checkout is unavailable.</Label>
          )}
        </Panel>
      )}
      {!value && (
        <Action
          label="Choose a course"
          onPress={() => router.replace("/marketplace")}
        />
      )}
    </Page>
  );
}
