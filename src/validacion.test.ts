import { describe, it, expect } from "vitest";
import { esquemaDominio } from "./validacion.js";

describe("esquemaDominio", () => {
  it("acepta un dominio común", () => {
    expect(esquemaDominio.safeParse("ejemplo.com").success).toBe(true);
  });

  it("limpia espacios y mayúsculas antes de validar", () => {
    const r = esquemaDominio.safeParse("  Ejemplo.COM ");
    expect(r.success).toBe(true);
    expect(r.data).toBe("ejemplo.com");
  });

  it("acepta subdominios y terminaciones de país", () => {
    expect(esquemaDominio.safeParse("tienda.ejemplo.com.ar").success).toBe(true);
  });

  // it.each corre el mismo test con cada valor de la lista.
  it.each([
    ["con espacio", "mal dominio"],
    ["sin terminación", "localhost"],
    ["una dirección IP", "192.168.0.1"],
    ["con protocolo", "https://ejemplo.com"],
    ["con puerto", "ejemplo.com:8080"],
    ["que empieza con guion", "-ejemplo.com"],
    ["vacío", ""],
  ])("rechaza un dominio %s", (_descripcion, valor) => {
    expect(esquemaDominio.safeParse(valor).success).toBe(false);
  });

  it("rechaza un dominio de más de 253 caracteres", () => {
    const largo = `${"a".repeat(60)}.`.repeat(5) + "com";
    expect(esquemaDominio.safeParse(largo).success).toBe(false);
  });
});
