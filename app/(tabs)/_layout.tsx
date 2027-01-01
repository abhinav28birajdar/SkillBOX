import { Workspace, useWorkspace } from "@/components/platform/Workspace";
import { useAuth } from "@/context/AuthContext";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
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
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.card,
          position: "absolute",
          left: 12,
          right: 12,
          bottom: Math.max(bottom, 10),
          marginHorizontal: 12,
          borderRadius: 35,
          borderWidth: 1,
          borderColor: c.line,
          shadowColor: "#153e80",
          shadowOpacity: 0.1,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 5 },
          elevation: 8,
          borderTopColor: c.line,
          paddingTop: 8,
          height: 69,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontFamily: c.bold, fontSize: 10 },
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
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 3,
                  borderRadius: 22,
                  backgroundColor: focused ? c.blue : "transparent",
                }}
              >
                <Ionicons
                  name={focused ? icon : (`${icon}-outline` as const)}
                  size={23}
                  color={focused ? "#fff" : color}
                />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
