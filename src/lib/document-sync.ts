import { stableJson } from "./stable-json";

export class SyncConflict extends Error {
  readonly code = "sync_conflict";
  constructor() {
    super("Outro aparelho alterou estes dados. Suas mudanças foram mantidas neste aparelho; revise antes de continuar.");
  }
}

export function assertDocumentPath(path: string, uid: string) {
  if (path !== "casal/main" && path !== `data/users/${uid}/dados`) {
    throw new Error("Sem permissão para acessar estes dados.");
  }
}

/** The revision is the exact persisted JSON, not a clock value controlled by a client. */
export function documentRevision(data: unknown): string {
  return stableJson(data ?? null);
}

export function assertRevision(expected: unknown, current: unknown) {
  if (typeof expected !== "string" || expected !== documentRevision(current)) throw new SyncConflict();
}

/** Serialize this page's writes without blocking independent documents. DB comparison remains required. */
export function documentWriteQueue() {
  const tails = new Map<string, Promise<unknown>>();
  return function enqueue<T>(path: string, work: () => Promise<T>): Promise<T> {
    const result = (tails.get(path) ?? Promise.resolve()).catch(() => undefined).then(work);
    tails.set(path, result);
    void result.finally(() => { if (tails.get(path) === result) tails.delete(path); }).catch(() => undefined);
    return result;
  };
}
/** Household membership comes from the database columns, never from the editable JSON document. */
export function withHouseMembers(data: unknown, ownerId: string, partnerId: string | null): unknown {
  if (!data || typeof data !== "object" || Array.isArray(data) || Object.keys(data).length === 0) return data;
  return { ...data, ownerId, partnerId: partnerId ?? "" };
}
