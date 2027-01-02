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
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { activityFeed, latestRead } from "./activity";
import { db } from "@/lib/client";
import { useDisplay } from "./DisplayProvider";
import { palette, layout } from "./display";
import { Ambient, shadow } from "./Surfaces";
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
        gap: c.space.sm,
        padding: c.space.md,
        borderRadius: 24,
        backgroundColor: c.card,
      }}
    >
      {[0.45, 0.94, 0.72].map((width) => (
        <View
          key={width}
          style={{
            height: 16,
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
            width: 40,
            height: 40,
            borderRadius: c.radius.input,
            backgroundColor: "white",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <Image
            source={require("../../assets/images/skillbox-logo.png")}
            accessibilityLabel="Skill Box"
            style={{ width: 48, height: 48 }}
          />
        </View>
      )}
      <Text
        style={{
          fontFamily: c.bold,
          fontSize: c.size.heading,
          letterSpacing: -0.9,
          color: c.ink,
        }}
      >
        Skill<Text style={{ color: c.accent }}>Box</Text>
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
        gap: c.space.sm,
        paddingVertical: c.space.xs,
        minHeight: c.space.touch,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View
        style={{
          backgroundColor: c.tint,
          borderRadius: c.radius.input,
          padding: c.space.xs,
        }}
      >
        <Ionicons name={icon} color={c.accent} size={24} />
      </View>
      <View style={{ flex: 1, gap: c.space.micro }}>
        <Text
          style={{ color: c.ink, fontSize: c.size.body, fontFamily: c.bold }}
        >
          {label}
        </Text>
        {hint && (
          <Text
            style={{
              color: c.muted,
              fontSize: c.size.caption,
              lineHeight: c.leading.caption,
              fontFamily: c.body,
            }}
          >
            {hint}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={16} color={c.muted} />
    </Pressable>
  );
}
export function Label({
  children,
  title = false,
  muted = false,
  alert = false,
}: {
  children: ReactNode;
  title?: boolean;
  muted?: boolean;
  alert?: boolean;
}) {
  const c = usePalette();
  return (
    <Text
      selectable
      accessibilityRole={alert ? "alert" : title ? "header" : undefined}
      accessibilityLiveRegion={alert ? "polite" : "none"}
      style={{
        color: alert ? c.warn : muted ? c.muted : c.ink,
        fontSize: title ? c.size.heading : c.size.body,
        lineHeight: title ? c.leading.heading : c.leading.body,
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
  const { inset } = layout(useWindowDimensions().width);
  return (
    <View
      style={{
        ...shadow(c),
        padding: inset,
        gap: c.space.sm,
        borderRadius: c.radius.card,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {children}
    </View>
  );
}
export function Field({
  label,
  onFocus,
  onBlur,
  style,
  secureTextEntry,
  ...props
}: TextInputProps & { label: string }) {
  const c = usePalette();
  const [focused, focus] = useState(false);
  const [revealed, reveal] = useState(false);
  const password = secureTextEntry && label === "Password";
  return (
    <View style={{ gap: c.space.xs }}>
      <Text
        style={{
          fontFamily: c.bold,
          fontSize: c.size.caption,
          lineHeight: c.leading.caption,
          color: c.ink,
        }}
      >
        {label}
      </Text>
      <View>
        <TextInput
          secureTextEntry={secureTextEntry && !revealed}
          accessibilityLabel={label}
          autoCapitalize="none"
          selectionColor={c.accent}
          onFocus={(e) => {
            focus(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focus(false);
            onBlur?.(e);
          }}
          placeholderTextColor={c.muted}
          style={[
            {
              paddingHorizontal: c.space.sm,
              paddingVertical: c.space.xs,
              borderRadius: c.radius.input,
              borderWidth: 1,
              borderColor: focused ? c.accent : c.inputEdge,
              backgroundColor: c.paper,
              fontFamily: c.body,
              color: c.ink,
              minHeight: props.multiline ? 96 : c.space.touch,
              textAlignVertical: props.multiline ? "top" : "center",
              fontSize: c.size.body,
            },
            props.autoComplete === "one-time-code" && {
              fontSize: c.size.heading,
              fontFamily: c.bold,
              letterSpacing: 4,
              textAlign: "center",
            },
            password && { paddingRight: c.space.touch },
            style,
          ]}
          {...props}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            disabled={props.editable === false}
            onPress={() => reveal(!revealed)}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: c.space.touch,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons
              name={revealed ? "eye-off-outline" : "eye-outline"}
              color={c.accent}
              size={20}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Action({
  label,
  onPress,
  quiet = false,
  plain = false,
  disabled = false,
  selected,
}: {
  label: string;
  onPress: () => unknown;
  quiet?: boolean;
  plain?: boolean;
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
          opacity: pressed ? c.depth.opacity.pressed : 1,
          minHeight: c.space.touch,
          paddingHorizontal: c.space.sm,
          paddingVertical: c.space.xs,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: plain
            ? "transparent"
            : disabled || (quiet && !selected)
              ? c.tint
              : c.fill,
          borderRadius: c.radius.pill,
          borderWidth: 1,
          borderColor:
            selected || (c.contrast && !plain) ? c.ink : "transparent",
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
          <ActivityIndicator
            color={
              disabled
                ? c.ink
                : plain || (quiet && !selected)
                  ? c.accent
                  : c.onFill
            }
          />
        ) : (
          <Text
            style={{
              fontFamily: c.bold,
              textAlign: "center",
              fontSize: c.size.body,
              color: disabled
                ? c.ink
                : plain || (quiet && !selected)
                  ? c.accent
                  : c.onFill,
            }}
          >
            {label}
          </Text>
        )}
      </Pressable>
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{
            color: c.warn,
            fontFamily: c.body,
            fontSize: c.size.body,
            paddingTop: c.space.xs,
          }}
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
  const metrics = layout(useWindowDimensions().width);
  const split = !!hero && metrics.wide;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (scrollTopKey) scroll.current?.scrollTo({ y: 0, animated: !reduce });
  }, [scrollTopKey, reduce]);
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: c.paper }}
      edges={["top", "left", "right"]}
    >
      {!c.contrast && <Ambient blue={c.blue} dark={c.dark} />}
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
            gap: c.space.md,
            paddingHorizontal: metrics.gutter,
            paddingTop: c.space.sm,
            paddingBottom: hero ? c.space.lg : 112,
            flexGrow: 1,
            width: "100%",
            maxWidth: split ? metrics.spread : hero ? 560 : metrics.max,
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
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: c.radius.pill,
                  backgroundColor: c.glass,
                }}
              >
                <Ionicons name="arrow-back" size={24} color={c.ink} />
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
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons
                    name="chatbubble-ellipses"
                    color={c.onFill}
                    size={24}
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
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: c.radius.pill,
                  backgroundColor: c.glass,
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
          <View
            style={{
              flexDirection: split ? "row" : "column",
              alignItems: split ? "center" : "stretch",
              gap: split ? c.space.section : c.space.md,
              ...(split ? { flexGrow: 1, paddingBottom: c.space.xl } : {}),
            }}
          >
            {!!hero && (
              <View style={split ? { flex: 1 } : undefined}>{hero}</View>
            )}
            <View
              style={{
                gap: c.space.sm,
                minWidth: 0,
                ...(split ? { flex: 1 } : {}),
              }}
            >
              <Text
                accessibilityRole="header"
                style={{
                  fontSize: c.size.page,
                  lineHeight: c.leading.page,
                  fontFamily: c.title,
                  letterSpacing: -1.1,
                  color: c.ink,
                }}
              >
                {title}
              </Text>
              {children}
            </View>
          </View>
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
