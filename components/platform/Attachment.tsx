import { useState } from "react";
import { Linking } from "react-native";
import * as Picker from "expo-document-picker";
import { randomUUID } from "expo-crypto";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label } from "./ui";
export function Attach({
  target,
  path,
  select,
}: {
  target: string;
  path: string;
  select: (p: string) => void;
}) {
  const owner = useAuth().user!.id;
  const [name, show] = useState("");
  return (
    <>
      {path && <Label>{name} · ready to send</Label>}
      <Action
        quiet
        label={path ? "Detach" : "Attach PDF, JPEG or PNG (10 MB max)"}
        onPress={async () => {
          if (path) {
            select("");
            show("");
            return;
          }
          const pick = await Picker.getDocumentAsync({
            type: ["application/pdf", "image/png", "image/jpeg"],
          });
          if (pick.canceled) return;
          const asset = pick.assets[0];
          if (!asset.size || asset.size > 10000000)
            throw Error("Select a nonempty file up to 10 MB.");
          const bytes = await (await fetch(asset.uri)).arrayBuffer();
          const header = Array.from(new Uint8Array(bytes.slice(0, 8))).join(
            ",",
          );
          const format = header.startsWith("37,80,68,70,45,")
            ? ["pdf", "application/pdf"]
            : header.startsWith("255,216,255,")
              ? ["jpg", "image/jpeg"]
              : header === "137,80,78,71,13,10,26,10"
                ? ["png", "image/png"]
                : null;
          if (!format || bytes.byteLength > 10000000)
            throw Error("Unsupported attachment.");
          const key = [owner, target, randomUUID() + "." + format[0]].join("/");
          await read(
            db.storage
              .from("attachments")
              .upload(key, bytes, { contentType: format[1] }),
          );
          show(asset.name);
          select(key);
        }}
      />
    </>
  );
}
export function Attachment({ path }: { path: string | null }) {
  return path ? (
    <Action
      quiet
      label={"Open " + path.split(".").pop()?.toUpperCase() + " attachment"}
      onPress={async () => {
        const file = await read(
          db.storage.from("attachments").createSignedUrl(path, 120),
        );
        await Linking.openURL(file.signedUrl);
      }}
    />
  ) : null;
}
