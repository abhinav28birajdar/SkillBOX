import { db, read } from "@/lib/client";
import { router } from "expo-router";
import { Page, Action, Panel, Label, useRows } from "@/components/platform/ui";
export default function Certificates() {
  const { value, status } = useRows(
    () =>
      read(
        db
          .from("certificates")
          .select("*")
          .order("issued_at", { ascending: false }),
      ),
    "certificates",
  );
  return (
    <Page title="Certificates">
      {status}
      {value?.length === 0 && (
        <Label>Complete all lessons to earn your first certificate.</Label>
      )}
      {value?.map((c) => (
        <Panel key={c.id}>
          <Label title>{c.revoked_at ? "Revoked" : "Course completed"}</Label>
          <Label>{new Date(c.issued_at).toLocaleDateString()}</Label>
          <Label>Course {c.course}</Label>
          <Label>Certificate {c.id}</Label>
          <Action
            label="Verify certificate"
            onPress={() =>
              router.push({ pathname: "/verify/[id]", params: { id: c.id } })
            }
          />
        </Panel>
      ))}
    </Page>
  );
}
