import * as fs from "expo-file-system/legacy";
import { Platform } from "react-native";
export const folder = (owner: string) =>
  fs.cacheDirectory + "skillbox-" + owner + "/";
export const tasks = new Map<string, fs.DownloadResumable>();
export async function purge(owner: string) {
  if (Platform.OS === "web" || !fs.cacheDirectory) return;
  for (const [key, task] of tasks)
    if (key.startsWith(folder(owner))) {
      tasks.delete(key);
      await task.cancelAsync().catch(() => undefined);
    }
  await fs.deleteAsync(folder(owner), { idempotent: true });
}
