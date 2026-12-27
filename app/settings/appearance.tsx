import { useDisplay } from "@/components/platform/DisplayProvider";
import { Page, Panel, Label, Action } from "@/components/platform/ui";
export default function Appearance() {
  const { display, ready, warning, update } = useDisplay();
  return (
    <Page title="Appearance and accessibility">
      <Label>
        These settings apply to everyone using SkillBOX on this device.
      </Label>
      {!!warning && <Label>{warning}</Label>}
      <Panel>
        <Label title>Theme</Label>
        {(["system", "light", "dark"] as const).map((theme) => (
          <Action
            key={theme}
            disabled={!ready}
            quiet={theme !== display.theme}
            selected={theme === display.theme}
            label={
              theme === "system"
                ? "Match device"
                : theme === "light"
                  ? "Light"
                  : "Dark"
            }
            onPress={() => update({ theme })}
          />
        ))}
      </Panel>
      <Panel>
        <Label title>Reading</Label>
        <Label muted>Preview how lesson text and instructions will look.</Label>
        <Action
          disabled={!ready}
          selected={display.large}
          quiet={!display.large}
          label={display.large ? "Large text on" : "Large text off"}
          onPress={() => update({ large: !display.large })}
        />
        <Action
          disabled={!ready}
          selected={display.contrast}
          quiet={!display.contrast}
          label={display.contrast ? "High contrast on" : "High contrast off"}
          onPress={() => update({ contrast: !display.contrast })}
        />
      </Panel>
      <Action
        quiet
        disabled={!ready}
        label="Restore default appearance"
        onPress={() =>
          update({ theme: "system", large: false, contrast: false })
        }
      />
    </Page>
  );
}
