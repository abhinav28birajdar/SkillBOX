import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useReducedMotion } from "react-native-reanimated";
import {
  ActivityIndicator,
  Image,
  Animated,
  AppState,
  Pressable,
  Text,
  TextInput,
  View,
  ScrollView,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { activityFeed, latestRead } from "./activity";
import { db } from "@/lib/client";
import { useDisplay } from "./DisplayProvider";
import { palette } from "./display";
export function usePalette() {
  const { display, fonts } = useDisplay();
  return {
    ...palette(display, useColorScheme()),
    title: fonts ? "SkillHeading" : undefined,
    body: fonts ? "SkillBody" : undefined,
    bold: fonts ? "SkillBold" : undefined,
  };
}
export function Skeleton() {
  const c = usePalette(),
    opacity = useRef(new Animated.Value(0.65)).current,
    reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence(
        [0.3, 1].map((toValue) =>
          Animated.timing(opacity, {
            toValue,
            duration: 700,
            useNativeDriver: Platform.OS !== "web",
            isInteraction: false,
          }),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduce]);
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{
        opacity,
        gap: 11,
        padding: 20,
        borderRadius: 24,
        backgroundColor: c.card,
      }}
    >
      {[0.45, 0.94, 0.72].map((width) => (
        <View
          key={width}
          style={{
            height: 13,
            borderRadius: 8,
            backgroundColor: c.line,
            width: (width * 100 + "%") as `${number}%`,
          }}
        />
      ))}
    </Animated.View>
  );
}
export function Brand({ compact = false }: { compact?: boolean }) {
  const c = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {!compact && (
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 15,
            backgroundColor: "white",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <Image
            source={require("../../assets/images/skillbox-logo.png")}
            accessibilityLabel="Skill Box"
            style={{ width: 47, height: 47 }}
          />
        </View>
      )}
      <Text
        style={{
          fontFamily: c.bold,
          fontSize: 19,
          letterSpacing: -0.9,
          color: c.ink,
        }}
      >
        Skill<Text style={{ color: c.dark ? c.accent : c.blue }}>Box</Text>
      </Text>
    </View>
  );
}
export function MenuRow({
  label,
  icon,
  onPress,
  hint,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  hint?: string;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        paddingVertical: 6,
        minHeight: 52,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ backgroundColor: c.tint, borderRadius: 16, padding: 11 }}>
        <Ionicons name={icon} color={c.accent} size={21} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{ color: c.ink, fontSize: 16 * c.scale, fontFamily: c.bold }}
        >
          {label}
        </Text>
        {hint && (
          <Text
            style={{
              color: c.muted,
              fontSize: 13 * c.scale,
              fontFamily: c.body,
            }}
          >
            {hint}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={17} color={c.muted} />
    </Pressable>
  );
}
export function Label({
  children,
  title = false,
  muted = false,
}: {
  children: ReactNode;
  title?: boolean;
  muted?: boolean;
}) {
  const c = usePalette();
  return (
    <Text
      selectable
      style={{
        color: muted ? c.muted : c.ink,
        fontSize: (title ? 23 : 16) * c.scale,
        lineHeight: (title ? 30 : 24) * c.scale,
        fontFamily: title ? c.title : c.body,
        letterSpacing: title ? -0.6 : 0,
      }}
    >
      {children}
    </Text>
  );
}
export function Panel({ children }: { children: ReactNode }) {
  const c = usePalette();
  return (
    <View
      style={{
        padding: 20,
        gap: 12,
        borderRadius: 26,
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {children}
    </View>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = usePalette();
  const [focused, focus] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Text
        style={{ fontFamily: c.bold, fontSize: 14 * c.scale, color: c.ink }}
      >
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        selectionColor={c.accent}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        style={{
          padding: 14,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: focused ? c.accent : c.line,
          backgroundColor: c.paper,
          fontFamily: c.body,
          color: c.ink,
          minHeight: props.multiline ? 94 : 52,
          textAlignVertical: props.multiline ? "top" : "center",
          fontSize: 17 * c.scale,
        }}
        {...props}
      />
    </View>
  );
}
export function Action({
  label,
  onPress,
  quiet = false,
  disabled = false,
  selected,
}: {
  label: string;
  onPress: () => unknown;
  quiet?: boolean;
  disabled?: boolean;
  selected?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    lock = useRef(false),
    c = usePalette();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy || disabled, selected }}
        disabled={busy || disabled}
        style={({ pressed }) => ({
          opacity: disabled || pressed ? 0.55 : 1,
          minHeight: 48,
          padding: 12,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: quiet ? c.tint : c.fill,
          borderRadius: 30,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
        onPress={async () => {
          if (lock.current) return;
          lock.current = true;
          setBusy(true);
          setError("");
          try {
            await onPress();
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : "Unable to complete this action. Try again.",
            );
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        {busy ? (
          <ActivityIndicator color={quiet ? c.accent : c.onFill} />
        ) : (
          <Text
            style={{
              fontFamily: c.bold,
              textAlign: "center",
              fontSize: 16 * c.scale,
              color: quiet ? c.accent : c.onFill,
            }}
          >
            {label}
          </Text>
        )}
      </Pressable>
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ color: c.warn, fontFamily: c.body, paddingTop: 6 }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
export function Page({
  title,
  children,
  back = true,
  hero,
  guide = false,
  scrollEndKey,
  scrollTopKey,
}: {
  title: string;
  children: ReactNode;
  back?: boolean;
  hero?: ReactNode;
  guide?: boolean;
  scrollEndKey?: number;
  scrollTopKey?: number;
}) {
  const c = usePalette();
  const { display, update, ready } = useDisplay();
  const scroll = useRef<ScrollView>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (scrollTopKey) scroll.current?.scrollTo({ y: 0, animated: !reduce });
  }, [scrollTopKey, reduce]);
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: c.paper }}
      edges={["top", "left", "right"]}
    >
      <StatusBar style={c.dark ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scroll}
          onContentSizeChange={
            scrollEndKey
              ? () => scroll.current?.scrollToEnd({ animated: !reduce })
              : undefined
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 16,
            padding: 20,
            paddingBottom: 112,
            width: "100%",
            maxWidth: 700,
            alignSelf: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {back && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/")
                }
                style={{
                  padding: 11,
                  borderRadius: 25,
                  backgroundColor: c.card,
                }}
              >
                <Ionicons name="arrow-back" size={22} color={c.ink} />
              </Pressable>
            )}
            <Brand compact={!!hero} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              {guide && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open skill guide"
                  onPress={() => router.push("/ai-tutor")}
                  style={{
                    backgroundColor: c.blue,
                    width: 45,
                    height: 45,
                    borderRadius: 24,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons
                    name="chatbubble-ellipses"
                    color="white"
                    size={23}
                  />
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  c.dark ? "Switch to light mode" : "Switch to dark mode"
                }
                disabled={!ready}
                onPress={() =>
                  void update({
                    ...display,
                    theme: c.dark ? "light" : "dark",
                  }).catch(() => undefined)
                }
                style={{
                  padding: 12,
                  borderRadius: 25,
                  backgroundColor: c.card,
                }}
              >
                <Ionicons
                  name={c.dark ? "sunny-outline" : "moon-outline"}
                  size={20}
                  color={c.ink}
                />
              </Pressable>
            </View>
          </View>
          {hero}
          <Text
            accessibilityRole="header"
            style={{
              fontSize: 32 * c.scale,
              lineHeight: 41 * c.scale,
              fontFamily: c.title,
              letterSpacing: -1.1,
              color: c.ink,
            }}
          >
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
// Reuse one Postgres Changes subscription across all focused activity widgets.
const watchActivity = activityFeed((notify) => {
  const channel = db
    .channel("activity-" + Math.random())
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "activity_updates" },
      (event) => {
        if (event.eventType === "DELETE") return;
        const owner = event.new.owner;
        if (typeof owner === "string" || owner === null) notify(owner);
      },
    )
    .subscribe((state) => {
      if (state === "SUBSCRIBED") notify();
    });
  return () => {
    void db.removeChannel(channel);
  };
});
export function useRows<T>(
  load: () => Promise<T>,
  key: string,
  table?: string,
  filter?: string,
) {
  const ref = useRef(load);
  ref.current = load;
  const [data, setData] = useState<{ key: string; value: T }>(),
    [error, setError] = useState(""),
    [rev, bump] = useState(0);
  const refresh = useCallback(() => bump((n) => n + 1), []);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const { refresh: sync, stop } = latestRead(async () => {
        try {
          const value = await ref.current();
          if (live) {
            setData({ key, value });
            setError("");
          }
        } catch (e) {
          if (live) {
            setData(undefined);
            setError(e instanceof Error ? e.message : "Connection failed");
          }
        }
      });
      void sync();
      const app = AppState.addEventListener("change", (s) => {
        if (s === "active") void sync();
      });
      // Several writes can complete one lesson. Coalesce hints before rereading under RLS.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const schedule = () => {
        if (!live || timer) return;
        timer = setTimeout(() => {
          timer = undefined;
          if (live) void sync();
        }, 220);
      };
      const release =
        table === "activity_updates"
          ? watchActivity(schedule, filter)
          : undefined;
      const channel =
        table && !release
          ? db
              .channel(table + "-" + rev + "-" + Math.random())
              .on(
                "postgres_changes",
                { event: "*", schema: "public", table, filter },
                schedule,
              )
              .subscribe((s) => {
                if (s === "SUBSCRIBED") void sync();
              })
          : undefined;
      return () => {
        live = false;
        stop();
        release?.();
        clearTimeout(timer);
        app.remove();
        if (channel) void db.removeChannel(channel);
      };
    }, [key, rev, table, filter]),
  );
  const value = data?.key === key ? data.value : undefined;
  return {
    value,
    refresh,
    status: error ? (
      <Panel>
        <Label>{error}</Label>
        <Action label="Retry" onPress={refresh} />
      </Panel>
    ) : value === undefined ? (
      <Skeleton />
    ) : null,
  };
}
