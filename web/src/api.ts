// Comunicación con la API del monitor. El panel no revisa nada por su cuenta:
// todo el trabajo lo hace el backend, y acá solo se piden y se muestran los resultados.

export type Estado = "ok" | "aviso" | "error";

// Lo que devuelve GET /api/ssl/:dominio cuando el análisis se hizo.
export interface RespuestaSsl {
  dominio: string;
  estado: Estado;
  mensaje: string;
  certificado: {
    emisor: string;
    vence: string; // fecha en formato ISO
    diasRestantes: number;
    valido: boolean;
    motivoInvalido: string | null;
  };
}

// Lo que devuelve la API cuando algo falla (middleware de errores).
export interface ErrorApi {
  codigo: string;
  mensaje: string;
}

export type Resultado =
  | { tipo: "analisis"; status: number; datos: RespuestaSsl; json: unknown }
  | { tipo: "error"; status: number; datos: ErrorApi; json: unknown }
  | { tipo: "sin-conexion" };

export async function analizarDominio(dominio: string): Promise<Resultado> {
  try {
    const respuesta = await fetch(`/api/ssl/${encodeURIComponent(dominio)}`);
    const json = await respuesta.json();
    if (respuesta.ok) {
      return { tipo: "analisis", status: respuesta.status, datos: json as RespuestaSsl, json };
    }
    return { tipo: "error", status: respuesta.status, datos: (json as { error: ErrorApi }).error, json };
  } catch {
    // No hubo respuesta JSON: la API no está corriendo.
    return { tipo: "sin-conexion" };
  }
}

export async function apiDisponible(): Promise<boolean> {
  try {
    const respuesta = await fetch("/api/salud");
    return respuesta.ok;
  } catch {
    return false;
  }
}

// Un análisis guardado en el historial (GET /api/analisis).
export interface AnalisisGuardado {
  id: number;
  dominio: string;
  estado: Estado;
  mensaje: string;
  diasRestantes: number;
  revisadoEn: string; // fecha ISO
}

// Los últimos análisis guardados en la base. Si la API no responde, lista vacía.
export async function obtenerHistorial(limite = 8): Promise<AnalisisGuardado[]> {
  try {
    const respuesta = await fetch(`/api/analisis?limite=${limite}`);
    if (!respuesta.ok) return [];
    const json = (await respuesta.json()) as { analisis: AnalisisGuardado[] };
    return json.analisis;
  } catch {
    return [];
  }
}
