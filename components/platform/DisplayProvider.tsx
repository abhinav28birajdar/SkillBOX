import {
  createContext,
  useState,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type Display, parseDisplay } from "./display";
const key = "skillbox.display.v1";
function useSettings() {
  const [display, set] = useState(() => parseDisplay(null)),
    [ready, loaded] = useState(false),
    [warning, warn] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (live) set(parseDisplay(raw));
      })
      .catch(() => {
        if (live) warn("Could not read your display settings.");
      })
      .finally(() => {
        if (live) loaded(true);
      });
    return () => {
      live = false;
    };
  }, []);
  async function update(change: Partial<Display>) {
    if (!ready || busy.current)
      throw Error("Please wait for the current setting to save.");
    busy.current = true;
    try {
      const next = { ...display, ...change };
      await AsyncStorage.setItem(key, JSON.stringify(next));
      set(next);
      warn("");
    } finally {
      busy.current = false;
    }
  }
  return { display, ready, warning, update };
}
const Context = createContext<ReturnType<typeof useSettings> | null>(null);
export function DisplayProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useSettings()}>{children}</Context.Provider>;
}
export function useDisplay() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Display provider missing");
  return ctx;
}
