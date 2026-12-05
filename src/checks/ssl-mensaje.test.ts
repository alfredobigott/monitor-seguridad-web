import { describe, it, expect } from "vitest";
import { describirResultado, DIAS_AVISO } from "./ssl-mensaje.js";
import type { ResultadoSsl } from "./ssl.js";

// Fábrica de resultados de prueba: arma uno válido y deja cambiar solo lo que interesa.
function crear(cambios: Partial<ResultadoSsl>): ResultadoSsl {
  return {
    dominio: "ejemplo.com",
    emisor: "Let's Encrypt",
    vence: new Date("2027-01-31T12:00:00Z"),
    diasRestantes: 58,
    valido: true,
    ...cambios,
  };
}

describe("describirResultado", () => {
  it("da ok si es válido y faltan más de 30 días", () => {
    const r = describirResultado(crear({}));
    expect(r.estado).toBe("ok");
    expect(r.mensaje).toContain("Let's Encrypt");
  });

  it("da aviso si faltan pocos días", () => {
    const r = describirResultado(crear({ diasRestantes: 10 }));
    expect(r.estado).toBe("aviso");
    expect(r.mensaje).toContain("10 días");
  });

  it("da aviso justo en el borde de 30 días", () => {
    const r = describirResultado(crear({ diasRestantes: DIAS_AVISO }));
    expect(r.estado).toBe("aviso");
  });

  it("da ok a los 31 días, uno más que el borde", () => {
    const r = describirResultado(crear({ diasRestantes: DIAS_AVISO + 1 }));
    expect(r.estado).toBe("ok");
  });

  it("da error si el certificado venció", () => {
    const r = describirResultado(crear({ diasRestantes: -5 }));
    expect(r.estado).toBe("error");
    expect(r.mensaje).toContain("VENCIÓ hace 5 días");
  });

  it("da error si no es confiable, aunque esté en fecha", () => {
    const r = describirResultado(
      crear({ valido: false, motivoInvalido: "DEPTH_ZERO_SELF_SIGNED_CERT" }),
    );
    expect(r.estado).toBe("error");
    expect(r.mensaje).toContain("DEPTH_ZERO_SELF_SIGNED_CERT");
  });

  it("si está vencido y además no es confiable, avisa primero el vencimiento", () => {
    const r = describirResultado(crear({ diasRestantes: -1, valido: false }));
    expect(r.mensaje).toContain("VENCIÓ");
  });
});
