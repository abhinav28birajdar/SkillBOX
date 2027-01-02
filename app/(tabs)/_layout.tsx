import { Workspace, useWorkspace } from "@/components/platform/Workspace";
import { useAuth } from "@/context/AuthContext";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Glass, shadow } from "@/components/platform/Surfaces";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePalette } from "@/components/platform/ui";
const items = [
  ["home", "Home", "home"],
  ["explore", "Explore", "compass"],
  ["learning", "My Learning", "book"],
  ["inbox", "Messages", "chatbubbles"],
  ["account", "Profile", "person"],
] as const;
export default function Layout() {
  const { user } = useAuth();
  return (
    <Workspace key={user?.id}>
      <Sections />
    </Workspace>
  );
}
function Sections() {
  const coach = useWorkspace()?.coach;
  const c = usePalette();
  const { width } = useWindowDimensions();
  const margin = Math.max(width < 400 ? 8 : 16, (width - 768) / 2);
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarBackground: () => (
          <View
            style={{ flex: 1, borderRadius: c.radius.card, overflow: "hidden" }}
          >
            <Glass tone={c} />
          </View>
        ),
        tabBarStyle: {
          ...shadow(c, true),
          backgroundColor: "transparent",
          position: "absolute",
          bottom: Math.max(bottom, 8),
          marginHorizontal: margin,
          borderRadius: c.radius.card,
          borderWidth: 1,
          borderColor: c.edge,
          borderTopColor: c.edge,
          paddingVertical: 8,
          height: 72,
        },
        tabBarShowLabel: width >= 480 && c.scale === 1,
        tabBarLabelStyle: { fontFamily: c.bold, fontSize: c.size.caption },
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: "below-icon",
      }}
    >
      {items.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: coach && name === "home" ? "Studio" : title,
            tabBarAccessibilityLabel:
              coach && name === "home" ? "Studio" : title,
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: c.radius.pill,
                  backgroundColor: focused ? c.blue : "transparent",
                }}
              >
                <Ionicons
                  name={focused ? icon : (`${icon}-outline` as const)}
                  size={24}
                  color={focused ? "#021125" : color}
                />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
