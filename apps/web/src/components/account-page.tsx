"use client";

import { demoSessionKey } from "@/content/app-nav";
import { signOut } from "@/lib/auth-actions";

import { AccountMenu } from "./account-menu";

export function AccountPage({
  kind,
  name,
  email,
  avatarUrl,
}: {
  kind: "account" | "demo";
  name: string;
  email: string;
  avatarUrl: string | null;
}) {
  if (kind === "demo") {
    return (
      <AccountMenu
        avatarUrl={null}
        email=""
        kind="demo"
        name=""
        onLeave={() => {
          window.sessionStorage.removeItem(demoSessionKey);
          window.location.assign("/app/overview");
        }}
      />
    );
  }
  return <AccountMenu avatarUrl={avatarUrl} email={email} kind="account" name={name} onLeave={() => void signOut()} />;
}
