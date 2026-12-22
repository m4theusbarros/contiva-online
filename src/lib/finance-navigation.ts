/** Every exit waits for the finance frame to persist its pending edits. */
export async function leaveFinance(flush: (() => Promise<void>) | null, leave: () => Promise<unknown>) {
  await flush?.();
  await leave();
}
