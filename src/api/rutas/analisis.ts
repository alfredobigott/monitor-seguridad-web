import { Router } from "express";
import { z } from "zod";
import { esquemaDominio } from "../../validacion.js";
import { listarAnalisis } from "../../datos/analisis.js";
import { ErrorHttp } from "../errores.js";

export const rutasAnalisis = Router();

// Los parámetros de la URL (?dominio=...&limite=...) llegan siempre como texto.
// z.coerce.number() convierte "20" en 20; .default(20) se usa si no viene.
const esquemaConsulta = z.object({
  dominio: esquemaDominio.optional(),
  limite: z.coerce.number().int().min(1).max(100).default(20),
});

// GET /api/analisis              → los últimos análisis de todos los dominios
// GET /api/analisis?dominio=x.com → el historial de un dominio
rutasAnalisis.get("/", (req, res) => {
  const consulta = esquemaConsulta.safeParse(req.query);
  if (!consulta.success) {
    throw new ErrorHttp(400, "CONSULTA_INVALIDA", consulta.error.issues[0].message);
  }

  const analisis = listarAnalisis(consulta.data);
  res.json({ total: analisis.length, analisis });
});
