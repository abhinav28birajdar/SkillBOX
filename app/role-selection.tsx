import { router } from "expo-router";
import { Action, Label, Page, Panel } from "@/components/platform/ui";
export default function Role() {
  return (
    <Page title="How do you want to start?">
      <Panel>
        <Label title>Learn a skill</Label>
        <Label>Browse courses, join a class and track your progress.</Label>
        <Action
          label="Create learner account"
          onPress={() => router.push("/signup")}
        />
      </Panel>
      <Panel>
        <Label title>Teach a course</Label>
        <Label>
          Everyone starts as a learner. Verify your email, set up your profile
          and apply to teach from your account. An administrator reviews
          applications before you can publish.
        </Label>
        <Action
          label="Start instructor application"
          onPress={() =>
            router.push({ pathname: "/signup", params: { intent: "teach" } })
          }
        />
      </Panel>
      <Action
        quiet
        label="Already registered? Sign in"
        onPress={() => router.push("/login")}
      />
    </Page>
  );
}
