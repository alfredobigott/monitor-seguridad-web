import { obtenerDb } from "./db.js";
import type { Estado } from "../checks/ssl-mensaje.js";

// Un análisis tal como se guarda y se devuelve: los nombres en camelCase, como en el resto del código.
export interface Analisis {
  id: number;
  dominio: string;
  estado: Estado;
  mensaje: string;
  emisor: string;
  vence: string; // fecha ISO
  diasRestantes: number;
  valido: boolean;
  motivoInvalido: string | null;
  revisadoEn: string; // fecha ISO
}

// Para guardar no hace falta el id: lo pone SQLite.
export type AnalisisNuevo = Omit<Analisis, "id">;

// Así llega una fila desde SQLite: nombres en snake_case y valido como 0 o 1.
interface FilaAnalisis {
  id: number;
  dominio: string;
  estado: Estado;
  mensaje: string;
  emisor: string;
  vence: string;
  dias_restantes: number;
  valido: number;
  motivo_invalido: string | null;
  revisado_en: string;
}

function desdeFila(f: FilaAnalisis): Analisis {
  return {
    id: f.id,
    dominio: f.dominio,
    estado: f.estado,
    mensaje: f.mensaje,
    emisor: f.emisor,
    vence: f.vence,
    diasRestantes: f.dias_restantes,
    valido: f.valido === 1, // SQLite no tiene booleanos: guarda 1 o 0
    motivoInvalido: f.motivo_invalido,
    revisadoEn: f.revisado_en,
  };
}

export function guardarAnalisis(a: AnalisisNuevo): Analisis {
  // Los "?" son parámetros: SQLite inserta los valores por separado del texto SQL.
  // Nunca se arma el SQL pegando textos del usuario: eso evita la inyección SQL.
  const resultado = obtenerDb()
    .prepare(
      `INSERT INTO analisis
         (dominio, estado, mensaje, emisor, vence, dias_restantes, valido, motivo_invalido, revisado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(a.dominio, a.estado, a.mensaje, a.emisor, a.vence, a.diasRestantes, a.valido ? 1 : 0, a.motivoInvalido, a.revisadoEn);

  return { id: Number(resultado.lastInsertRowid), ...a };
}

// Los más recientes primero. Si viene un dominio, solo los de ese dominio.
export function listarAnalisis(filtro: { dominio?: string; limite: number }): Analisis[] {
  const db = obtenerDb();
  const filas = filtro.dominio
    ? db
        .prepare("SELECT * FROM analisis WHERE dominio = ? ORDER BY revisado_en DESC, id DESC LIMIT ?")
        .all(filtro.dominio, filtro.limite)
    : db.prepare("SELECT * FROM analisis ORDER BY revisado_en DESC, id DESC LIMIT ?").all(filtro.limite);

  return (filas as unknown as FilaAnalisis[]).map(desdeFila);
}
