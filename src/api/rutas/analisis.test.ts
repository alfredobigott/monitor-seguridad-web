import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { crearApp } from "../app.js";
import { guardarAnalisis } from "../../datos/analisis.js";

// Se levanta la app en un puerto libre (0 = que elija el sistema) y se le pega con fetch.
let servidor: Server;
let base: string;

beforeAll(() => {
  servidor = crearApp().listen(0);
  base = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  guardarAnalisis({
    dominio: "panaderia.com.ar",
    estado: "aviso",
    mensaje: "⚠ Vence en 12 días.",
    emisor: "Let's Encrypt",
    vence: "2026-12-26T12:00:00.000Z",
    diasRestantes: 12,
    valido: true,
    motivoInvalido: null,
    revisadoEn: "2026-12-14T12:00:00.000Z",
  });
});

afterAll(() => {
  servidor.close();
});

describe("GET /api/analisis", () => {
  it("devuelve el historial de un dominio", async () => {
    const r = await fetch(`${base}/api/analisis?dominio=panaderia.com.ar`);
    expect(r.status).toBe(200);
    const json = await r.json();
    expect(json.total).toBe(1);
    expect(json.analisis[0].estado).toBe("aviso");
  });

  it("rechaza un límite fuera de rango con 400", async () => {
    const r = await fetch(`${base}/api/analisis?limite=0`);
    expect(r.status).toBe(400);
    expect((await r.json()).error.codigo).toBe("CONSULTA_INVALIDA");
  });

  it("rechaza un dominio mal escrito con 400", async () => {
    const r = await fetch(`${base}/api/analisis?dominio=mal%20dominio`);
    expect(r.status).toBe(400);
  });
});
