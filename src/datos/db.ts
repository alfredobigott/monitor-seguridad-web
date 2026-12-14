import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Capa de datos: el único lugar del proyecto que sabe que existe SQLite.
// Si mañana cambiamos a PostgreSQL, solo cambia la carpeta datos/.

// La ruta del archivo sale de una variable de entorno, con un valor por defecto.
// Los tests usan ":memory:": una base que vive en memoria y desaparece al terminar.
const RUTA_DB = process.env.DB_PATH ?? "data/monitor.db";

let db: DatabaseSync | undefined;

// Abre la base la primera vez que se pide y después devuelve siempre la misma conexión.
export function obtenerDb(): DatabaseSync {
  if (!db) {
    if (RUTA_DB !== ":memory:") {
      mkdirSync(dirname(RUTA_DB), { recursive: true }); // crea la carpeta data/ si no existe
    }
    db = new DatabaseSync(RUTA_DB);
    crearTablas(db);
  }
  return db;
}

// IF NOT EXISTS: si la tabla ya está, no hace nada. Así se puede correr en cada arranque.
function crearTablas(base: DatabaseSync): void {
  base.exec(`
    CREATE TABLE IF NOT EXISTS analisis (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      dominio         TEXT    NOT NULL,
      estado          TEXT    NOT NULL CHECK (estado IN ('ok', 'aviso', 'error')),
      mensaje         TEXT    NOT NULL,
      emisor          TEXT    NOT NULL,
      vence           TEXT    NOT NULL,
      dias_restantes  INTEGER NOT NULL,
      valido          INTEGER NOT NULL,
      motivo_invalido TEXT,
      revisado_en     TEXT    NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_analisis_dominio ON analisis (dominio, revisado_en);
  `);
}
