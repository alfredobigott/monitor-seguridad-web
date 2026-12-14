import { describe, it, expect } from "vitest";
import { guardarAnalisis, listarAnalisis, type AnalisisNuevo } from "./analisis.js";

function crear(cambios: Partial<AnalisisNuevo>): AnalisisNuevo {
  return {
    dominio: "ejemplo.com",
    estado: "ok",
    mensaje: "✔ Certificado válido.",
    emisor: "Let's Encrypt",
    vence: "2027-01-31T12:00:00.000Z",
    diasRestantes: 58,
    valido: true,
    motivoInvalido: null,
    revisadoEn: "2026-12-14T12:00:00.000Z",
    ...cambios,
  };
}

// Todos los tests de este archivo comparten la misma base en memoria, por eso usan dominios distintos.
describe("historial de análisis (SQLite)", () => {
  it("guarda un análisis y le asigna un id", () => {
    const guardado = guardarAnalisis(crear({ dominio: "uno.com" }));
    expect(guardado.id).toBeGreaterThan(0);
    expect(guardado.dominio).toBe("uno.com");
  });

  it("devuelve el historial de un dominio, del más nuevo al más viejo", () => {
    guardarAnalisis(crear({ dominio: "dos.com", diasRestantes: 10, revisadoEn: "2026-12-01T10:00:00.000Z" }));
    guardarAnalisis(crear({ dominio: "dos.com", diasRestantes: 3, revisadoEn: "2026-12-08T10:00:00.000Z" }));
    guardarAnalisis(crear({ dominio: "otro.com" }));

    const historial = listarAnalisis({ dominio: "dos.com", limite: 20 });
    expect(historial).toHaveLength(2);
    expect(historial[0].diasRestantes).toBe(3); // el más reciente primero
  });

  it("convierte valido de 0/1 a true/false", () => {
    guardarAnalisis(crear({ dominio: "tres.com", valido: false, motivoInvalido: "DEPTH_ZERO_SELF_SIGNED_CERT" }));
    const [a] = listarAnalisis({ dominio: "tres.com", limite: 1 });
    expect(a.valido).toBe(false);
    expect(a.motivoInvalido).toBe("DEPTH_ZERO_SELF_SIGNED_CERT");
  });

  it("respeta el límite", () => {
    expect(listarAnalisis({ limite: 2 })).toHaveLength(2);
  });

  it("guarda un texto con comillas sin romper el SQL", () => {
    const mensaje = "x'); DROP TABLE analisis; --";
    guardarAnalisis(crear({ dominio: "cuatro.com", mensaje }));
    const [a] = listarAnalisis({ dominio: "cuatro.com", limite: 1 });
    expect(a.mensaje).toBe(mensaje); // se guardó como texto, no se ejecutó
    expect(listarAnalisis({ limite: 100 }).length).toBeGreaterThan(1); // la tabla sigue existiendo
  });
});
