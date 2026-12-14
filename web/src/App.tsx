import { useEffect, useState, type FormEvent } from "react";
import {
  analizarDominio,
  apiDisponible,
  obtenerHistorial,
  type AnalisisGuardado,
  type Estado,
  type Resultado,
  type RespuestaSsl,
} from "./api";

// Dominios para la demostración: uno de cada caso que maneja la API.
const EJEMPLOS = ["github.com", "expired-rsa-dv.ssl.com", "self-signed.badssl.com", "noexiste-xyz-123.com", "mal dominio"];

const COLOR: Record<Estado, { texto: string; borde: string; fondo: string }> = {
  ok: { texto: "text-ok", borde: "border-ok", fondo: "bg-ok" },
  aviso: { texto: "text-aviso", borde: "border-aviso", fondo: "bg-aviso" },
  error: { texto: "text-error", borde: "border-error", fondo: "bg-error" },
};

const TITULO: Record<Estado, string> = {
  ok: "Certificado vigente",
  aviso: "Hay que renovarlo pronto",
  error: "El certificado tiene un problema",
};

// Títulos claros para los errores que devuelve la API.
const TITULO_ERROR: Record<string, string> = {
  DOMINIO_INVALIDO: "El dominio está mal escrito",
  DOMINIO_INEXISTENTE: "Ese dominio no existe",
  TIEMPO_AGOTADO: "El sitio no respondió a tiempo",
  SIN_HTTPS: "El sitio no acepta conexiones seguras",
  SIN_CERTIFICADO: "El sitio no envió un certificado",
  ERROR_CONEXION: "No se pudo conectar con el sitio",
};

function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}

export default function App() {
  const [dominio, setDominio] = useState("");
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [historial, setHistorial] = useState<AnalisisGuardado[]>([]);
  const [api, setApi] = useState<"verificando" | "conectada" | "sin-conexion">("verificando");

  useEffect(() => {
    apiDisponible().then((ok) => setApi(ok ? "conectada" : "sin-conexion"));
    obtenerHistorial().then(setHistorial);
  }, []);

  async function analizar(objetivo: string) {
    const limpio = objetivo.trim();
    if (!limpio || cargando) return;
    setDominio(limpio);
    setCargando(true);
    const r = await analizarDominio(limpio);
    setResultado(r);
    setCargando(false);
    setApi(r.tipo === "sin-conexion" ? "sin-conexion" : "conectada");

    // El análisis ya quedó guardado en la base: se vuelve a pedir el historial.
    if (r.tipo === "analisis") {
      setHistorial(await obtenerHistorial());
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    analizar(dominio);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-extrabold tracking-tight">Monitor de seguridad web</p>
        <EstadoApi api={api} />
      </header>

      <main className="mt-12 flex-1">
        <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          ¿Qué sitio querés revisar?
        </h1>
        <p className="mt-3 max-w-xl text-lg text-pizarra">
          Escribí el dominio y te decimos si su certificado de seguridad está vigente y cuándo vence.
        </p>

        <form onSubmit={enviar} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="dominio" className="sr-only">
            Dominio
          </label>
          <input
            id="dominio"
            value={dominio}
            onChange={(e) => setDominio(e.target.value)}
            placeholder="ejemplo.com"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-lg border-2 border-borde bg-white px-4 py-3 text-lg outline-none focus-visible:border-tinta"
          />
          <button
            type="submit"
            disabled={cargando || !dominio.trim()}
            className="rounded-lg bg-tinta px-6 py-3 text-lg font-semibold text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-tinta disabled:opacity-50"
          >
            {cargando ? "Analizando…" : "Analizar"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-pizarra">Probar con:</span>
          {EJEMPLOS.map((ejemplo) => (
            <button
              key={ejemplo}
              type="button"
              onClick={() => analizar(ejemplo)}
              disabled={cargando}
              className="rounded-full border border-borde bg-white px-3 py-1 hover:border-tinta focus-visible:outline-2 focus-visible:outline-tinta disabled:opacity-50"
            >
              {ejemplo}
            </button>
          ))}
        </div>

        <section aria-live="polite" className="mt-10">
          {resultado?.tipo === "analisis" && <Analisis datos={resultado.datos} />}
          {resultado?.tipo === "error" && <ErrorDeApi codigo={resultado.datos.codigo} mensaje={resultado.datos.mensaje} />}
          {resultado?.tipo === "sin-conexion" && <SinConexion />}
          {resultado && resultado.tipo !== "sin-conexion" && (
            <RespuestaCruda status={resultado.status} json={resultado.json} />
          )}
        </section>

        {historial.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-semibold">Historial guardado</h2>
            <p className="mt-1 text-sm text-pizarra">
              Cada revisión queda registrada, así se puede ver cómo cambia un sitio con el tiempo.
            </p>
            <ul className="mt-3 divide-y divide-borde border-y border-borde">
              {historial.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => analizar(h.dominio)}
                    className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 py-3 text-left hover:bg-white focus-visible:outline-2 focus-visible:outline-tinta"
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${COLOR[h.estado].fondo}`} aria-hidden="true" />
                    <span className="font-medium">{h.dominio}</span>
                    <span className="text-pizarra">
                      {h.diasRestantes < 0 ? `vencido hace ${-h.diasRestantes} días` : `vence en ${h.diasRestantes} días`}
                    </span>
                    <span className="ml-auto whitespace-nowrap text-sm tabular-nums text-pizarra">
                      {fechaYHora(h.revisadoEn)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="mt-16 text-sm text-pizarra">
        Práctica Profesionalizante de Teclab. La API y los chequeos son parte del proyecto; este panel de
        demostración se generó con asistencia de IA.
      </footer>
    </div>
  );
}

function fechaYHora(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function EstadoApi({ api }: { api: "verificando" | "conectada" | "sin-conexion" }) {
  const texto = { verificando: "Verificando la API…", conectada: "API conectada", "sin-conexion": "API sin conexión" }[api];
  const color = { verificando: "bg-borde", conectada: "bg-ok", "sin-conexion": "bg-error" }[api];
  return (
    <p className="flex items-center gap-2 text-sm text-pizarra">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} aria-hidden="true" />
      {texto}
    </p>
  );
}

function Analisis({ datos }: { datos: RespuestaSsl }) {
  const { certificado, estado } = datos;
  const vencido = certificado.diasRestantes < 0;
  const color = COLOR[estado];

  return (
    <article className="grid gap-8 rounded-2xl border border-borde bg-white p-6 sm:grid-cols-[auto_1fr] sm:p-8">
      {/* El sello: el dato principal, en grande */}
      <div
        key={`${datos.dominio}-${certificado.vence}`}
        className={`sello flex h-40 w-40 flex-col items-center justify-center self-center justify-self-center rounded-full border-[6px] ${color.borde} ${color.texto}`}
      >
        <span className="text-5xl font-extrabold tabular-nums leading-none">{Math.abs(certificado.diasRestantes)}</span>
        <span className="mt-2 text-center text-sm font-semibold leading-tight">
          {vencido ? "días vencido" : "días para vencer"}
        </span>
      </div>

      <div className="min-w-0">
        <p className="text-sm text-pizarra">{datos.dominio}</p>
        <h2 className={`mt-1 text-2xl font-extrabold ${color.texto}`}>{TITULO[estado]}</h2>
        <p className="mt-3 text-pretty">{datos.mensaje}</p>

        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-pizarra">Emitido por</dt>
          <dd className="font-medium">{certificado.emisor}</dd>
          <dt className="text-pizarra">Vence el</dt>
          <dd className="font-medium">{fechaCorta(certificado.vence)}</dd>
          <dt className="text-pizarra">Confiable</dt>
          <dd className="font-medium">{certificado.valido ? "Sí" : "No"}</dd>
          {certificado.motivoInvalido && (
            <>
              <dt className="text-pizarra">Motivo</dt>
              <dd className="break-all font-medium">{certificado.motivoInvalido}</dd>
            </>
          )}
        </dl>
      </div>
    </article>
  );
}

function ErrorDeApi({ codigo, mensaje }: { codigo: string; mensaje: string }) {
  return (
    <article className="rounded-2xl border-2 border-error bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-extrabold text-error">{TITULO_ERROR[codigo] ?? "No se pudo completar el análisis"}</h2>
      <p className="mt-3">{mensaje}</p>
      <p className="mt-4 text-sm text-pizarra">Revisá cómo está escrito el dominio y probá de nuevo.</p>
    </article>
  );
}

function SinConexion() {
  return (
    <article className="rounded-2xl border-2 border-error bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-extrabold text-error">La API no está corriendo</h2>
      <p className="mt-3">
        Abrí otra terminal en la carpeta del proyecto, ejecutá <code className="rounded bg-papel px-1.5 py-0.5">npm run api</code> y
        volvé a analizar.
      </p>
    </article>
  );
}

// Muestra lo que devolvió el backend tal cual: código HTTP y JSON.
function RespuestaCruda({ status, json }: { status: number; json: unknown }) {
  return (
    <details className="mt-4 rounded-xl border border-borde bg-white">
      <summary className="cursor-pointer px-5 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-tinta">
        Ver la respuesta de la API (HTTP {status})
      </summary>
      <pre className="overflow-x-auto border-t border-borde px-5 py-4 text-sm leading-relaxed">
        {JSON.stringify(json, null, 2)}
      </pre>
    </details>
  );
}
