import { revisarCertificado } from "../checks/ssl.js";
import { describirResultado } from "../checks/ssl-mensaje.js";
import { guardarAnalisis, type Analisis } from "../datos/analisis.js";

// Capa de servicio: la "receta" de un análisis completo.
// No sabe nada de Express (rutas) ni de SQL (datos): solo coordina los pasos.
export async function analizarYGuardar(dominio: string): Promise<Analisis> {
  const resultado = await revisarCertificado(dominio); // 1. leer el certificado (si falla, el error sube solo)
  const { estado, mensaje } = describirResultado(resultado); // 2. traducirlo a un mensaje

  return guardarAnalisis({
    // 3. guardarlo en el historial
    dominio,
    estado,
    mensaje,
    emisor: resultado.emisor,
    vence: resultado.vence.toISOString(),
    diasRestantes: resultado.diasRestantes,
    valido: resultado.valido,
    motivoInvalido: resultado.motivoInvalido ?? null,
    revisadoEn: new Date().toISOString(),
  });
}
