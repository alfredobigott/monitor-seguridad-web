import { Router } from "express";
import { esquemaDominio } from "../../validacion.js";
import { analizarYGuardar } from "../../servicios/analisis.js";
import { ErrorHttp } from "../errores.js";

export const rutasSsl = Router();

// GET /api/ssl/:dominio  →  ":dominio" es un parámetro: llega en req.params.dominio
// Capa de rutas: valida la entrada, llama al servicio y arma la respuesta HTTP.
rutasSsl.get("/:dominio", async (req, res) => {
  // 1. Validar la entrada antes de usarla. safeParse no lanza: devuelve éxito o los problemas.
  const validacion = esquemaDominio.safeParse(req.params.dominio);
  if (!validacion.success) {
    // 400 Bad Request: el cliente mandó un dato mal formado.
    throw new ErrorHttp(400, "DOMINIO_INVALIDO", validacion.error.issues[0].message);
  }

  // 2. Hacer el trabajo: revisar, describir y guardar en el historial.
  //    Si falla, Express 5 manda el error al middleware de errores solo.
  const a = await analizarYGuardar(validacion.data);

  // 3. Responder. 200 OK: el chequeo se hizo, aunque el certificado esté vencido.
  //    Un certificado vencido es un resultado del análisis, no un error de la API.
  res.json({
    dominio: a.dominio,
    estado: a.estado,
    mensaje: a.mensaje,
    certificado: {
      emisor: a.emisor,
      vence: a.vence,
      diasRestantes: a.diasRestantes,
      valido: a.valido,
      motivoInvalido: a.motivoInvalido,
    },
    revisadoEn: a.revisadoEn,
  });
});
