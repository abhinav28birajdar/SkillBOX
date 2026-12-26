import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
} from "@/components/platform/ui";
import { Share } from "react-native";
export default function Invitations() {
  const id = useAuth().user!.id,
    [code, set] = useState("");
  const { value, status, refresh } = useRows(
    async () => ({
      mine: await read(db.from("invitations").select().maybeSingle()),
      used: await read(db.from("referrals").select("created_at").maybeSingle()),
    }),
    id,
  );
  return (
    <Page title="Invite a friend">
      {status}
      {value && (
        <>
          <Panel>
            {value.mine ? (
              <>
                <Label>{value.mine.code}</Label>
                <Label>{value.mine.redemptions} accepted</Label>
                <Action
                  label="Share invite"
                  onPress={() =>
                    Share.share({
                      message:
                        "Enter this code in SkillBOX under Invite a friend · " +
                        value.mine!.code,
                    })
                  }
                />
              </>
            ) : (
              <Action
                label="Create invite code"
                onPress={async () => {
                  await read(db.from("invitations").insert({ owner: id }));
                  refresh();
                }}
              />
            )}
          </Panel>
          <Panel>
            {value.used ? (
              <Label>
                Invitation accepted on{" "}
                {new Date(value.used.created_at).toLocaleDateString()}
              </Label>
            ) : (
              <>
                <Field
                  label="Friend’s invite code"
                  value={code}
                  onChangeText={set}
                />
                <Action
                  label="Accept invitation"
                  onPress={async () => {
                    await read(
                      db.rpc("redeem_invite", { invite: code.trim() }),
                    );
                    refresh();
                  }}
                />
              </>
            )}
          </Panel>
        </>
      )}
    </Page>
  );
}
