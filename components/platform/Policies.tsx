import { Linking } from "react-native";
import { policyUrl } from "@/lib/policy";
import { Action, Label } from "./ui";
export function Policies() {
  const terms = policyUrl(process.env.EXPO_PUBLIC_TERMS_URL),
    privacy = policyUrl(process.env.EXPO_PUBLIC_PRIVACY_URL);
  return (
    <>
      {terms && (
        <Action
          quiet
          label="Terms of use"
          onPress={() => Linking.openURL(terms)}
        />
      )}
      {privacy && (
        <Action
          quiet
          label="Privacy policy"
          onPress={() => Linking.openURL(privacy)}
        />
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
    </>
  );
}
