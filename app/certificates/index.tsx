import { db, read } from "@/lib/client";
import { router } from "expo-router";
import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as fs from "expo-file-system/legacy";
import { useAuth } from "@/context/AuthContext";
import { certificateHTML } from "@/components/platform/credential";
import { Page, Action, Panel, Label, useRows } from "@/components/platform/ui";
async function download(id: string, html: string) {
  if (Platform.OS === "web") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([html], { type: "text/html;charset=utf-8" }),
    );
    link.download = "SkillBOX-" + id + ".html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw Error("File sharing is unavailable on this device.");
  const { uri } = await Print.printToFileAsync({ html });
  try {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
    });
  } finally {
    await fs.deleteAsync(uri, { idempotent: true });
  }
}
export default function Certificates() {
  const user = useAuth().user!;
  const { value, status } = useRows(async () => {
    const certs = await read(
      db.from("certificates").select().order("issued_at", { ascending: false }),
    );
    const courses = certs.length
      ? await read(
          db
            .from("courses")
            .select("id,title")
            .in(
              "id",
              certs.map((c) => c.course),
            ),
        )
      : [];
    return certs.map((c) => ({
      ...c,
      title: courses.find((course) => course.id === c.course)?.title,
    }));
  }, user.id);
  return (
    <Page title="Certificates">
      {status}
      {value?.length === 0 && (
        <Label>Complete all lessons to earn your first certificate.</Label>
      )}
      {value?.map((c) => (
        <Panel key={c.id}>
          <Label title>{c.title || c.course}</Label>
          <Label>
            {c.revoked_at ? "Revoked" : "Course completed"} ·{" "}
            {new Date(c.issued_at).toLocaleDateString()}
          </Label>
          <Label>{user.name}</Label>
          <Label>Certificate {c.id}</Label>
          <Action
            label="Verify certificate"
            onPress={() =>
              router.push({ pathname: "/verify/[id]", params: { id: c.id } })
            }
          />
          {!c.revoked_at && c.title && (
            <Action
              quiet
              label={
                Platform.OS === "web"
                  ? "Download printable HTML"
                  : "Save or share PDF"
              }
              onPress={async () => {
                const state = await read(
                  db.rpc("verify_certificate", { credential: c.id }),
                );
                if (!state?.startsWith("Issued"))
                  throw Error("This certificate is no longer valid.");
                await download(
                  c.id,
                  certificateHTML(
                    user.name,
                    c.title!,
                    new Date(c.issued_at).toISOString().slice(0, 10),
                    c.id,
                  ),
                );
              }}
            />
          )}
        </Panel>
      ))}
    </Page>
  );
}
