import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { usePalette } from "@/components/platform/ui";
const items = [
  ["home", "Home", "home"],
  ["explore", "Explore", "compass"],
  ["learning", "My Learning", "book"],
  ["inbox", "Messages", "chatbubbles"],
  ["account", "Profile", "person"],
] as const;
export default function Layout() {
  const c = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card },
      }}
    >
      {items.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => (
              <Ionicons name={icon} size={23} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
