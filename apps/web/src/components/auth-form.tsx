import { Button, Input } from "@pulse/ui";

export function AuthForm({
  action,
  submitLabel,
  nextPath,
  error,
  notice,
}: {
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
  nextPath?: string;
  error?: string;
  notice?: string;
}) {
  return (
    <form action={action} className="auth-form">
      {nextPath ? <input name="next" type="hidden" value={nextPath} /> : null}
      <Input autoComplete="email" label="Email" name="email" required type="email" />
      <Input autoComplete="current-password" label="Password" minLength={8} name="password" required type="password" />
      {error ? <p className="pulse-field-error">{error}</p> : null}
      {notice ? <p className="pulse-prose">{notice}</p> : null}
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
