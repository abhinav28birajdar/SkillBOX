import { useCallback, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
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
import { db } from "@/lib/client";
import { useDisplay } from "./DisplayProvider";
import { palette } from "./display";
export function usePalette() {
  return palette(useDisplay().display, useColorScheme());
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
        fontWeight: title ? "700" : "400",
      }}
    >
      {children}
    </Text>
  );
}
export function Panel({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        padding: 20,
        gap: 12,
        borderRadius: 20,
        backgroundColor: usePalette().card,
      }}
    >
      {children}
    </View>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = usePalette();
  return (
    <View style={{ gap: 4 }}>
      <Label muted>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        style={{
          padding: 14,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: c.muted,
          color: c.ink,
          minHeight: 52,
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
          backgroundColor: quiet ? "transparent" : "#4843cd",
          borderRadius: 14,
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
          <ActivityIndicator color={quiet ? c.accent : "#fff"} />
        ) : (
          <Text
            style={{
              fontWeight: "700",
              fontSize: 16 * c.scale,
              color: quiet ? c.accent : "#fff",
            }}
          >
            {label}
          </Text>
        )}
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: c.ink }}>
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
}: {
  title: string;
  children: ReactNode;
  back?: boolean;
}) {
  const c = usePalette();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: c.paper }}
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 16,
            padding: 20,
            paddingBottom: 72,
            width: "100%",
            maxWidth: 760,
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
            <Text style={{ fontWeight: "900", fontSize: 19, color: c.accent }}>
              SkillBOX
            </Text>
            {back && (
              <Action
                quiet
                label="Back"
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/")
                }
              />
            )}
          </View>
          <Text
            accessibilityRole="header"
            style={{ fontSize: 32 * c.scale, fontWeight: "800", color: c.ink }}
          >
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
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
      let live = true,
        seq = 0;
      async function sync() {
        const n = ++seq;
        try {
          const value = await ref.current();
          if (live && seq === n) {
            setData({ key, value });
            setError("");
          }
        } catch (e) {
          if (live && n === seq) {
            setData(undefined);
            setError(e instanceof Error ? e.message : "Connection failed");
          }
        }
      }
      void sync();
      const app = AppState.addEventListener("change", (s) => {
        if (s === "active") void sync();
      });
      const channel = table
        ? db
            .channel(table + key + rev + Math.random())
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table, filter },
              sync,
            )
            .subscribe((s) => {
              if (s === "SUBSCRIBED") void sync();
            })
        : undefined;
      return () => {
        live = false;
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
      <ActivityIndicator />
    ) : null,
  };
}
