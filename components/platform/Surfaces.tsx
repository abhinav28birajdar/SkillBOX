import { memo, useId } from "react";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { depth, type palette } from "./display";
type Tone = ReturnType<typeof palette>;

export function shadow(c: Tone, floating = false): ViewStyle {
  if (c.contrast) return {};
  const { radius, opacity, offset } = depth.shadow;
  if (Platform.OS === "web")
    return {
      boxShadow: `0 ${offset}px ${floating ? 24 : radius}px ${c.shadow}${floating ? "21" : "12"}`,
    };
  return {
    shadowColor: c.shadow,
    shadowOpacity: floating ? 0.14 : opacity,
    shadowOffset: { width: 0, height: offset },
    shadowRadius: radius,
    elevation: floating ? depth.elevation.floating : depth.elevation.card,
  };
}

// Keep blur off scrolling lists and use an opaque fallback in high contrast.
export function Glass({ tone }: { tone: Tone }) {
  if (!tone.contrast && Platform.OS === "ios") {
    return (
      <BlurView
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        intensity={depth.blur}
        tint={tone.dark ? "dark" : "light"}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: tone.card + "c9" },
          ]}
        />
      </BlurView>
    );
  }
  const filter =
    !tone.contrast && Platform.OS === "web"
      ? ({ backdropFilter: `blur(${depth.blur}px)` } as ViewStyle)
      : {};
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: tone.glass }, filter]}
    />
  );
}

export const Ambient = memo(function Ambient({
  blue,
  dark,
}: {
  blue: string;
  dark: boolean;
}) {
  const id = "wash" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <View
      accessible={false}
      pointerEvents="none"
      style={{ position: "absolute", left: 0, right: 0, top: 0, height: 400 }}
    >
      <Svg width="100%" height="100%" accessible={false}>
        <Defs>
          <RadialGradient id={id} cx="82%" cy="0%" rx="74%" ry="100%">
            <Stop
              offset="0%"
              stopColor={blue}
              stopOpacity={dark ? 0.2 : 0.15}
            />
            <Stop offset="100%" stopColor={blue} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
});
