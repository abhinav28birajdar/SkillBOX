import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/context/AuthContext";
import { usePalette } from "./ui";
export type Space = "Learner" | "Coach";
const context = createContext<{
  coach: boolean;
  choose: (space: Space) => void;
  warning: boolean;
} | null>(null);
export function Workspace({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const key = user?.role === "teacher" ? "skillbox.workspace." + user.id : "";
  const [active, activate] = useState(""),
    [pending, select] = useState<string | null>(null),
    [warning, warn] = useState(false);
  useEffect(() => {
    let alive = true;
    if (key && pending === null)
      void AsyncStorage.getItem(key)
        .then((mode) => {
          if (alive) activate(mode === "Coach" ? key : "");
        })
        .catch(() => {
          if (alive) warn(true);
        });
    return () => {
      alive = false;
    };
  }, [key, pending]);
  function choose(mode: Space) {
    if (mode === "Coach" && !key) {
      router.navigate("/account");
      return;
    }
    const next = mode === "Coach" ? key : "";
    select(next);
    activate(next);
    router.navigate("/home");
    if (key)
      void AsyncStorage.setItem(key, mode)
        .then(() => warn(false))
        .catch(() => warn(true));
  }
  return (
    <context.Provider
      value={{ coach: !!key && key === active, choose, warning }}
    >
      {children}
    </context.Provider>
  );
}
export const useWorkspace = () => useContext(context);
export function SwitchMode() {
  const c = usePalette(),
    state = useWorkspace(),
    { user } = useAuth();
  if (!state || user?.role === "admin") return null;
  return (
    <View style={{ gap: 4 }}>
      <View
        style={{
          flexDirection: "row",
          gap: 4,
          padding: 4,
          backgroundColor: c.tint,
          borderRadius: 32,
        }}
      >
        {(["Learner", "Coach"] as const).map((s) => {
          const selected = state.coach === (s === "Coach");
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityLabel={"Switch to " + s}
              accessibilityState={{ selected }}
              onPress={() => state.choose(s)}
              style={{
                backgroundColor: selected ? c.card : "transparent",
                borderRadius: 32,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                flex: 1,
                minHeight: 48,
              }}
            >
              <Ionicons
                name={s === "Coach" ? "easel-outline" : "school-outline"}
                color={selected ? c.accent : c.muted}
                size={19}
              />
              <Text
                style={{
                  color: selected ? c.accent : c.muted,
                  fontFamily: c.bold,
                  fontSize: c.size.body,
                }}
              >
                {s}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {state.warning && (
        <Text
          style={{ color: c.warn, fontFamily: c.body, fontSize: c.size.body }}
        >
          Couldn’t save your workspace on this device.
        </Text>
      )}
    </View>
  );
}
