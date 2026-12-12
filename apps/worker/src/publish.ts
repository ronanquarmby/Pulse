export type PublishClaim = { id: string; postId: string; attempts: number };

export async function runMockPublish(client: {
  realPublish: boolean;
  claim: () => Promise<PublishClaim | null>;
  settle: (jobId: string, outcome: "published") => Promise<void>;
}) {
  if (client.realPublish) return { claimed: false as const, skipped: true as const };
  const job = await client.claim();
  if (!job) return { claimed: false as const, skipped: false as const };
  await client.settle(job.id, "published");
  return { claimed: true as const, skipped: false as const, jobId: job.id };
}
