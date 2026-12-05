import { describe, it, expect } from "vitest";
import { calcularDiasRestantes } from "./ssl.js";

// calcularDiasRestantes recibe "hoy" como parámetro: así el test no depende de la fecha real.
describe("calcularDiasRestantes", () => {
  const hoy = new Date("2026-12-05T12:00:00Z");

  it("cuenta los días que faltan", () => {
    expect(calcularDiasRestantes(new Date("2026-12-15T12:00:00Z"), hoy)).toBe(10);
  });

  it("da 0 si vence más tarde el mismo día", () => {
    expect(calcularDiasRestantes(new Date("2026-12-05T20:00:00Z"), hoy)).toBe(0);
  });

  it("da un número negativo si ya venció", () => {
    expect(calcularDiasRestantes(new Date("2026-11-30T12:00:00Z"), hoy)).toBe(-5);
  });
});
