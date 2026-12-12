"use client";

import { Button, Input } from "@pulse/ui";

import { saveBrandForConnection } from "@/lib/auth-actions";

export function BrandSetupForm({
  from,
  next,
  notice,
  hasOrganization,
}: {
  from: string;
  next: string;
  notice: string | null;
  hasOrganization: boolean;
}) {
  return (
    <form action={saveBrandForConnection} className="auth-form">
      <input name="from" type="hidden" value={from} />
      <input name="next" type="hidden" value={next} />
      <p className="pulse-prose">
        {hasOrganization
          ? "Save a brand name. Connect Facebook turns on after that. Publishing stays off."
          : "Name the brand. Saving it creates the workspace and the brand. Publishing stays off."}
      </p>
      <Input label="Brand name" maxLength={120} minLength={2} name="name" required />
      <Input defaultValue="Africa/Johannesburg" label="Timezone" name="timezone" required />
      {notice ? <p className="pulse-field-error">{notice}</p> : null}
      <Button type="submit">Save brand</Button>
    </form>
  );
}
