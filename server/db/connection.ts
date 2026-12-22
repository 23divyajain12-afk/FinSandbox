import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../env.js';
import { SCHEMA } from './schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DB_PATH = env.DATABASE_PATH || path.resolve(__dirname, '../data/finance-sandbox.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  db = new Database(DB_PATH);
  // WAL mode for concurrent-read performance without an external server.
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  // Apply schema/migrations on first connection so stores work whether or not
  // initDb() was called explicitly (e.g. in tests that import app.ts directly).
  db.exec(SCHEMA);
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export function initDb(): void {
  const database = getDb();
  database.exec(SCHEMA);
}
