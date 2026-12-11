/**
 * `production.json` at the repository root (contract, plan §3 and docs/conventions.md):
 * the rooms promoted to production and the commit each approved version comes from.
 * Schema: schemas/production.schema.json. Written by the promotion and removal workflows (T06),
 * read by the production build (T04), which takes `rooms/<id>/…` as they were at `commit`.
 */
export interface ProductionRoom {
  /** Room id (folder name under rooms/). */
  id: string;
  /** Number of the room's issue. */
  issue: number;
  /** Full 40-character SHA of the approved commit. */
  commit: string;
}

export interface ProductionFile {
  rooms: ProductionRoom[];
}

export const PRODUCTION_FILE = "production.json";
