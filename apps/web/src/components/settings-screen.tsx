"use client";

import { useState } from "react";

import { Button, Card, Dialog } from "@pulse/ui";

import { offerFacts } from "@/content/offer";
import { SampleFrame } from "./sample-frame";

export function SettingsScreen() {
  const [connectOpen, setConnectOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <SampleFrame
      description="Connection, credits, and billing are placeholders. No Page is linked, no credits are issued, and no card is collected."
      emptyDescription="The empty settings view has no connection, no credits, and no plan."
      emptyTitle="No sample settings"
      errorMessage="This sample view failed on purpose. No account was changed."
      errorTitle="Sample unavailable"
      loadingLabel="Loading settings sample"
      title="Settings"
    >
      <div className="app-cards">
        <Card>
          <h2 className="pulse-h3">Facebook connection</h2>
          <p className="pulse-prose">Not connected. Reconnect is unavailable until a Page can be linked.</p>
          <Button onClick={() => setConnectOpen(true)} variant="secondary">
            Connect Facebook
          </Button>
        </Card>
        <Card>
          <h2 className="pulse-h3">Credits</h2>
          <p className="pulse-prose">Credits not issued. There is no balance and nothing can be spent.</p>
        </Card>
        <Card>
          <h2 className="pulse-h3">Plan</h2>
          <ul className="app-post-list">
            {offerFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="pulse-h3">Privacy</h2>
          <p className="pulse-prose">This demo has no account to export or delete.</p>
          <Button onClick={() => setDeleteOpen(true)} variant="destructive">
            Delete account
          </Button>
        </Card>
      </div>
      <Dialog onClose={() => setConnectOpen(false)} open={connectOpen} title="Facebook connection">
        <p className="pulse-prose">Facebook connection is not available. No Page is linked, and this button does not start login with Meta.</p>
        <Button onClick={() => setConnectOpen(false)} variant="secondary">
          Close
        </Button>
      </Dialog>
      <Dialog onClose={() => setDeleteOpen(false)} open={deleteOpen} title="Delete account">
        <p className="pulse-prose">Account deletion is not available. No account exists in this demo, so nothing can be removed.</p>
        <Button disabled variant="destructive">
          Deletion unavailable
        </Button>
      </Dialog>
    </SampleFrame>
  );
}
