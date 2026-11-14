// The database as the server code sees it: three calls with positional
// parameters, so the same handlers run on a Cloudflare D1 binding (a
// Worker), on D1 over Cloudflare's HTTP API, or on SQLite in the tests.
export type Row = Record<string, unknown>;

export interface Db {
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  first<T = Row>(sql: string, params?: unknown[]): Promise<T | null>;
  all<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

// A D1 binding's shape, the part used here (no dependency on Cloudflare's
// type package).
type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<{ meta: { changes?: number } }>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};
export type D1Like = { prepare(sql: string): D1Statement };

// D1 takes null, not undefined.
const bindable = (params: unknown[]) => params.map((v) => (v === undefined ? null : v));

export function fromD1(d1: D1Like): Db {
  const stmt = (sql: string, params: unknown[] = []) => d1.prepare(sql).bind(...bindable(params));
  return {
    async run(sql, params) {
      const r = await stmt(sql, params).run();
      return { changes: r.meta.changes ?? 0 };
    },
    first: (sql, params) => stmt(sql, params).first(),
    async all(sql, params) {
      return (await stmt(sql, params).all<never>()).results;
    },
  };
}
