import { Linking, View, Text, Pressable } from "react-native";
import { policyUrl } from "@/lib/policy";
import { Label, usePalette } from "./ui";
export function Policies() {
  const c = usePalette();
  const terms = policyUrl(process.env.EXPO_PUBLIC_TERMS_URL),
    privacy = policyUrl(process.env.EXPO_PUBLIC_PRIVACY_URL);
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: 16,
      }}
    >
      {(
        [
          ["Terms of use", terms],
          ["Privacy policy", privacy],
        ] as const
      ).map(
        ([label, url]) =>
          url && (
            <Pressable
              key={label}
              accessibilityRole="link"
              onPress={() => Linking.openURL(url)}
              style={{
                paddingVertical: 8,
                minHeight: 48,
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: c.body,
                  fontSize: c.size.caption,
                  color: c.muted,
                  textDecorationLine: "underline",
                }}
              >
                {label}
              </Text>
            </Pressable>
          ),
      )}
      {(!terms || !privacy) && (
        <Label muted>
          Policy approval pending.{" "}
          {terms
            ? "Privacy policy"
            : privacy
              ? "Terms of use"
              : "Terms of use and privacy policy"}{" "}
          unavailable in this build.
        </Label>
      )}
    </View>
  );
}
