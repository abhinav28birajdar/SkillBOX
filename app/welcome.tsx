import { router } from "expo-router";
import { Page, Panel, Label, Action } from "@/components/platform/ui";
import { Image } from "react-native";
export default function Welcome() {
  return (
    <Page title="Learn at your pace" back={false}>
      <Image
        source={require("../assets/images/icon.png")}
        style={{ width: 112, height: 112, borderRadius: 24 }}
      />
      <Panel>
        <Label>
          Choose a skill, pick up where you left off and ask your instructor for
          feedback.
        </Label>
        <Action label="Get started" onPress={() => router.push("/signup")} />
        <Action label="Sign in" quiet onPress={() => router.push("/login")} />
      </Panel>
    </Page>
  );
}
