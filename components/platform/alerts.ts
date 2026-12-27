import { Platform } from "react-native";
import { db } from "@/lib/client";
const channel = "study";
const prefix = (owner: string) => "study-" + owner + "-";
export async function scheduled(owner: string) {
  if (Platform.OS === "web") return [];
  const api = await import("expo-notifications");
  return (await api.getAllScheduledNotificationsAsync())
    .filter((n) => n.identifier.startsWith(prefix(owner)))
    .map((n) => n.identifier.slice(prefix(owner).length));
}
export async function cancelLocal(owner: string, id: string) {
  if (Platform.OS === "web") return;
  const api = await import("expo-notifications");
  await api.cancelScheduledNotificationAsync(prefix(owner) + id);
}
export async function clearLocal(owner: string) {
  if (Platform.OS === "web") return;
  const api = await import("expo-notifications");
  await Promise.all(
    (await scheduled(owner)).map((id) => cancelLocal(owner, id)),
  );
  for (const item of await api.getPresentedNotificationsAsync())
    if (
      item.request.identifier.startsWith(prefix(owner)) ||
      typeof item.request.content.data?.event === "string"
    )
      await api.dismissNotificationAsync(item.request.identifier);
  api.clearLastNotificationResponse();
}
export async function scheduleLocal(owner: string, id: string, due: string) {
  if (Platform.OS === "web")
    throw Error("Use the mobile app for device reminders.");
  const api = await import("expo-notifications");
  if (Platform.OS === "android")
    await api.setNotificationChannelAsync(channel, {
      name: "Study reminders",
      importance: api.AndroidImportance.DEFAULT,
    });
  let permission = await api.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain)
    permission = await api.requestPermissionsAsync();
  if (!permission.granted)
    throw Error(
      "Notifications are off. Allow SkillBOX notifications in device settings.",
    );
  const row = await db
    .from("reminders")
    .select("owner")
    .eq("id", id)
    .eq("owner", owner)
    .eq("due_at", due)
    .eq("delivered", false)
    .single();
  if (!row.data || Date.parse(due) <= Date.now())
    throw Error("Refresh your reminder and try again.");
  const trigger = {
    type: api.SchedulableTriggerInputTypes.DATE,
    date: new Date(due),
    channelId: channel,
  } as const;
  await api.scheduleNotificationAsync({
    identifier: prefix(owner) + id,
    content: {
      title: "SkillBOX",
      body: "You have a study reminder. Tap to view it.",
      data: { reminder: id },
    },
    trigger,
  });
  if ((await db.auth.getSession()).data.session?.user.id !== owner)
    await cancelLocal(owner, id);
}
