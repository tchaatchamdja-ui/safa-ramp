// Stockage local hors-ligne (SQLite) : inspections et données de référence
import * as SQLite from 'expo-sqlite';
import type { Inspection } from './inspection';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('safa-terrain.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS inspections (
          id TEXT PRIMARY KEY NOT NULL,
          statut TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          data TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      `);
      return db;
    })();
  }
  return dbPromise;
}

export const store = {
  async listInspections(): Promise<Inspection[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{ data: string }>('SELECT data FROM inspections ORDER BY updated_at DESC');
    return rows.map((r) => JSON.parse(r.data) as Inspection);
  },
  async getInspection(id: string): Promise<Inspection | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM inspections WHERE id = ?', id);
    return row ? (JSON.parse(row.data) as Inspection) : null;
  },
  async saveInspection(insp: Inspection): Promise<Inspection> {
    const db = await getDb();
    const next = { ...insp, updatedAt: new Date().toISOString() };
    await db.runAsync(
      'INSERT OR REPLACE INTO inspections (id, statut, updated_at, data) VALUES (?, ?, ?, ?)',
      next.id, next.statutLocal, next.updatedAt, JSON.stringify(next)
    );
    return next;
  },
  async deleteInspection(id: string) {
    const db = await getDb();
    await db.runAsync('DELETE FROM inspections WHERE id = ?', id);
  },
  async get<T>(key: string): Promise<T | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
    return row ? (JSON.parse(row.value) as T) : null;
  },
  async set(key: string, value: unknown) {
    const db = await getDb();
    await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, JSON.stringify(value));
  },
  async del(key: string) {
    const db = await getDb();
    await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  }
};
