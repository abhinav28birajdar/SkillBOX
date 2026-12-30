import Constants from "expo-constants";
import { AppState, Linking } from "react-native";
import { useEffect, useState } from "react";
import { db, read, configured } from "@/lib/client";
import { Action, Label, Page, Panel } from "./ui";
import { availability, type Availability } from "./service";

export function useAvailability(offline: boolean) {
  const [status, set] = useState<Availability>(null);
  const [attempt, reset] = useState(0);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!configured || offline) return;
    let live = true,
      busy = false;
    async function check() {
      if (busy) return;
      busy = true;
      try {
        const value = await read(db.rpc("service_status", {}));
        if (live) {
          set(
            availability(
              JSON.parse(value),
              Constants.expoConfig?.version || "",
            ),
          );
          fail(false);
        }
      } catch {
        if (live) fail(true);
      } finally {
        busy = false;
      }
    }
    void check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void check();
    }, 300000);
    return () => {
      live = false;
      listener.remove();
      clearInterval(timer);
    };
  }, [attempt, offline]);
  if (!status || offline) return null;
  return (
    <Page
      title={
        status === "update" ? "Update required" : "Maintenance in progress"
      }
      back={false}
    >
      <Panel>
        <Label>
          {status === "update"
            ? "This version is out of date. Install the latest stable version from the source where you got SkillBOX. On the web, refresh this page."
            : "We’re working on SkillBOX. Your account stays signed in. Please check back soon."}
        </Label>
        {status === "update" && (
          <Action
            label="View official releases"
            onPress={() =>
              Linking.openURL(
                "https://github.com/abhinav28birajdar/SkillBOX/releases",
              )
            }
          />
        )}
      </Panel>
      {failed && (
        <Label>
          Couldn’t refresh the service status. Check your connection.
        </Label>
      )}
      <Action label="Check again" onPress={() => reset((n) => n + 1)} />
    </Page>
  );
}
