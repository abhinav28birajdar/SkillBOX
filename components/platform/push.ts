import { Platform } from "react-native";
import { randomUUID } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { db, read } from "@/lib/client";
const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
const key = "skillbox.push.installation";
const account = "skillbox.push.owner";
export const pushCapable = Platform.OS !== "web" && !!projectId;
export async function registered(owner: string) {
  return pushCapable && (await SecureStore.getItemAsync(account)) === owner;
}
async function bind(owner: string, device: string, token: string) {
  const session = (await db.auth.getSession()).data.session;
  if (!session || session.user.id !== owner)
    throw Error("Account changed. Sign in again.");
  await read(
    db
      .rpc("register_device", { device, push_token: token })
      .setHeader("Authorization", "Bearer " + session.access_token),
  );
}
export async function unlink(owner: string) {
  if (!(await registered(owner))) return;
  const device = await SecureStore.getItemAsync(key);
  if (device) await bind(owner, device, "");
  if (await registered(owner)) await SecureStore.deleteItemAsync(account);
}
export async function register(
  owner: string,
  prompt = false,
  devicePushToken?: import("expo-notifications").DevicePushToken,
) {
  if (!pushCapable || !projectId)
    throw Error("This build does not support push delivery.");
  if (!prompt && !(await registered(owner))) return;
  const api = await import("expo-notifications");
  if (Platform.OS === "android")
    await api.setNotificationChannelAsync("updates", {
      name: "Inbox updates",
      importance: api.AndroidImportance.DEFAULT,
    });
  let permission = await api.getPermissionsAsync();
  if (!permission.granted && prompt && permission.canAskAgain)
    permission = await api.requestPermissionsAsync();
  if (!permission.granted) {
    await unlink(owner);
    if (prompt) throw Error("Allow SkillBOX notifications in device settings.");
    return;
  }
  const token = (
    await api.getExpoPushTokenAsync({ projectId, devicePushToken })
  ).data;
  if (!prompt && !(await registered(owner))) return;
  const device = (await SecureStore.getItemAsync(key)) || randomUUID();
  await SecureStore.setItemAsync(key, device);
  await bind(owner, device, token);
  await SecureStore.setItemAsync(account, owner);
}
