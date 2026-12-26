import { Page, Label, Action } from "./ui";
import { router } from "expo-router";
export default function Unavailable() {
  return (
    <Page title="Feature unavailable">
      <Label>This feature is not connected in this build.</Label>
      <Action label="Return home" onPress={() => router.replace("/")} />
    </Page>
  );
}
