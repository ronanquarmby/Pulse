const notices: Record<string, string> = {
  meta_denied: "Facebook login was cancelled. No Page was connected.",
  state_expired: "That Facebook connection request expired. Start it again.",
  state_replayed: "That Facebook connection request was already used.",
  state_not_found: "That Facebook connection request was not found.",
  state_mismatch: "That Facebook connection request belongs to a different sign-in.",
  token_refused: "Facebook refused the connection request. No Page was connected.",
  no_pages: "Facebook signed you in, but it did not return a Page. No Page was saved.",
  connected: "The Page is connected. Publishing stays off.",
  desktop_app:
    "This Facebook app is set up as a desktop app, so the Page was not saved. In the Meta app, open Settings, then Advanced, and set Native or desktop app to No. Then connect again.",
  meta_not_configured: "Facebook connection is not set up on the server. No Page is connected.",
  insufficient_page_task: "That Page is missing the Create content task.",
  page_unavailable: "That Page cannot be connected.",
  one_page_only: "This organization already has a connected Page.",
  unauthorized: "Sign in before connecting a Page.",
};

export function noticeFor(code: string | null) {
  if (!code || code === "choose") return null;
  return notices[code] ?? "Facebook connection did not finish. No Page was connected.";
}

const threadsNotices: Record<string, string> = {
  threads_denied: "Threads login was cancelled. The Facebook Page stays connected.",
  threads_not_configured: "Threads connection is not set up on the server. No Threads account is connected.",
  threads_unavailable: "That Threads account cannot be connected. The Facebook Page stays connected.",
  token_refused: "Threads refused the connection request. The Facebook Page stays connected.",
  state_expired: "That Threads connection request expired. Start it again.",
  state_replayed: "That Threads connection request was already used.",
  state_not_found: "That Threads connection request was not found.",
  state_mismatch: "That Threads connection request belongs to a different sign-in.",
  connected: "Threads is connected. This does not send a post.",
  unavailable: "Threads storage is not available until the reviewed migration is applied. The Facebook Page stays connected.",
};

export function threadsNoticeFor(code: string | null) {
  if (!code) return null;
  return threadsNotices[code] ?? "Threads connection did not finish. The Facebook Page stays connected.";
}
