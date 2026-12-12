export const overviewDemo = {
  pageConnected: false,
  creditsIssued: false,
  brand: "Sample brand",
  counts: [
    { id: "drafts", label: "Drafts", value: 2 },
    { id: "review", label: "In review", value: 1 },
    { id: "scheduled", label: "Scheduled", value: 1 },
    { id: "failed", label: "Failed", value: 1 },
  ],
  scheduled: [
    {
      id: "sample-scheduled",
      title: "Sample caption queued for Wednesday",
      status: "scheduled",
      when: "Wednesday 10:00, sample time",
    },
  ],
  approvals: [
    {
      id: "sample-review",
      title: "Sample caption awaiting approval",
      status: "review",
      when: "No due time",
    },
  ],
  attention: [
    {
      id: "sample-failed",
      title: "Sample caption that failed",
      status: "failed",
      when: "Not sent again from this screen",
    },
  ],
} as const;
