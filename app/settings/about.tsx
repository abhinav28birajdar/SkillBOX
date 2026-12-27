import { Policies } from "@/components/platform/Policies";
import Constants from "expo-constants";
import { Page, Label, Panel } from "@/components/platform/ui";
export default function About() {
  return (
    <Page title="About SkillBOX">
      <Panel>
        <Label title>SkillBOX {Constants.expoConfig?.version}</Label>
        <Label>Copyright © 2026 SkillBox. All rights reserved.</Label>
        <Label>
          Visit Support to ask a question or report a problem. To request
          account deletion, open your privacy settings.
        </Label>
        <Policies />
      </Panel>
    </Page>
  );
}
