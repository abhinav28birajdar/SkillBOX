import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import { Page, Label, Panel, MenuRow, Action } from "@/components/platform/ui";
const topics = [
  [
    "How do I confirm my email?",
    "Enter the newest signup code on Verify your email. If the email contains a link instead, open it on the device where you registered. On the sign-in page, choose Verify an email address to resend.",
  ],
  [
    "Where is my verification code?",
    "Check the address, spam folder and inbox. Some emails contain a link instead of a number. For a signup code, use Verify an email address. For a reset code, use Forgot password. Wait for the countdown before trying again. A team-only sender warning means the service owner needs to enable public email delivery.",
  ],
  [
    "How do I start a course?",
    "Open a course, select Enroll for free, then confirm. Choose Start course or open it later from My Learning.",
  ],
  [
    "When do I get my certificate?",
    "Complete each lesson, pass quizzes and wait for passing assignment grades. Find your certificates in Profile.",
  ],
  [
    "How do I list my business?",
    "Submit teaching experience from Profile. After approval, open Instructor dashboard and Manage my venue. Only publish a public teaching location.",
  ],
  [
    "How do I recover my account?",
    "Choose Forgot password on the sign-in screen. Follow the newest email on the same device. Never send a password, code or authenticator setup key to support.",
  ],
];
export default function Help() {
  const { user } = useAuth();
  const [active, set] = useState(-1);
  return (
    <Page title="Help center">
      <Label title>Common questions</Label>
      {topics.map(([question, answer], i) => (
        <Panel key={question}>
          <MenuRow
            label={question}
            icon={active === i ? "remove-circle-outline" : "add-circle-outline"}
            onPress={() => set(i === active ? -1 : i)}
          />
          {active === i && <Label>{answer}</Label>}
        </Panel>
      ))}
      <Action
        label={user ? "Contact support" : "Sign in to contact support"}
        onPress={() =>
          router.push(
            user
              ? "/support"
              : { pathname: "/login", params: { support: "yes" } },
          )
        }
      />
      {!user && (
        <Action
          quiet
          label="Recover my account"
          onPress={() => router.push("/forgot-password")}
        />
      )}
      <Action
        quiet
        label="About SkillBOX"
        onPress={() => router.push("/settings/about")}
      />
      {user && (
        <Action
          quiet
          label="Feedback and reports"
          onPress={() => router.push("/feedback")}
        />
      )}
    </Page>
  );
}
