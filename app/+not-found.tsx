import { router } from "expo-router";
import { Page, Panel, Label, Action } from "@/components/platform/ui";
import { Artwork } from "@/components/platform/Artwork";
export default function NotFoundScreen() {
  return (
    <Page
      title="Page not found"
      back={false}
      hero={<Artwork scene={1} compact />}
    >
      <Panel>
        <Label muted>
          404 · This link may be incomplete or the page may have moved.
        </Label>
        <Action label="Go to Home" onPress={() => router.replace("/")} />
      </Panel>
    </Page>
  );
}
