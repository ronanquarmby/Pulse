export function brandSetupNotice(code: string | undefined) {
  if (code === "name") return "Enter a brand name of at least 2 characters.";
  if (code === "failed") return "The brand was not saved. Check the name and timezone, then try again.";
  return null;
}
