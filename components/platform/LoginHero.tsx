import {
  View,
  Image,
  Animated,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { layout } from "./display";
import { shadow } from "./Surfaces";
import { usePalette } from "./ui";
export function LoginHero({ welcome = false }: { welcome?: boolean }) {
  const c = usePalette(),
    scale = useRef(new Animated.Value(1)).current,
    reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    scale.setValue(0.88);
    const motion = Animated.spring(scale, {
      toValue: 1,
      damping: 14,
      stiffness: 140,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start();
    return () => motion.stop();
  }, [reduced, scale]);
  const { width } = useWindowDimensions();
  const wide = layout(width).wide;
  const size = wide ? 176 : width < 350 ? 104 : welcome ? 136 : 112;
  return (
    <LinearGradient
      colors={
        c.dark
          ? ["#12294d", "#1156aa", "#0083ff"]
          : ["#dceeff", "#91caff", "#0083ff"]
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0.72 }}
      style={{
        height: wide ? 480 : size + 64,
        borderRadius: c.radius.sheet,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {[1.32, 1.86, 2.48].map((n) => (
        <View
          key={n}
          style={{
            position: "absolute",
            width: size * n,
            height: size * n,
            borderWidth: 1,
            borderColor: "#ffffff54",
            borderRadius: 260,
          }}
        />
      ))}
      <Animated.View
        style={{
          transform: [{ scale }],
          alignItems: "center",
          justifyContent: "center",
          height: size,
          width: size,
          borderRadius: size / 4,
          ...shadow(c, true),
          backgroundColor: "#fff",
        }}
      >
        <Image
          accessibilityLabel="Skill Box"
          source={require("../../assets/images/skillbox-logo.png")}
          style={{ height: size, width: size, borderRadius: size / 4 }}
        />
      </Animated.View>
      {(
        ["football-outline", "musical-notes", "code-slash", "videocam"] as const
      ).map((name, i) => (
        <View
          key={name}
          style={{
            position: "absolute",
            ...(i < 2
              ? { left: i === 0 ? "6%" : "14%" }
              : { right: i === 2 ? "14%" : "6%" }),
            ...(i % 2 ? { bottom: wide ? 80 : 24 } : { top: wide ? 80 : 24 }),
            padding: wide ? 16 : 8,
            backgroundColor: i === 1 || i === 2 ? c.navy + "ed" : "#ffffffed",
            borderRadius: c.radius.input,
            borderWidth: 1,
            borderColor: "#ffffff66",
            transform: [{ rotate: i % 2 ? "10deg" : "-10deg" }],
          }}
        >
          <Ionicons
            name={name}
            color={i === 1 || i === 2 ? "white" : "#005abd"}
            size={wide ? 32 : 24}
          />
        </View>
      ))}
    </LinearGradient>
  );
}
