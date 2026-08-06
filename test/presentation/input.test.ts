import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// input.ts usa readSync(process.stdin.fd) de forma bloqueante. Probarlo en
// proceso es frágil en ESM. Lo cubrimos con un test de integración: lanzamos
// src/index.ts como subproceso, controlamos stdin y $HOME (donde loadConfig
// lee el config). Aislado sin tocar el HOME del usuario.

const tmpRoot = mkdtempSync(join(tmpdir(), "weather-e2e-"));
const cliPath = join(import.meta.dir, "..", "..", "src", "index.ts");

beforeAll(() => {
  mkdirSync(join(tmpRoot, ".weather-cli"), { recursive: true });
  // config vacío -> menú no depende de ciudades
  writeFileSync(
    join(tmpRoot, ".weather-cli", "config.json"),
    JSON.stringify({ defaultCity: null, cities: [], unit: "celsius" }),
  );
});

afterAll(() => {
  if (existsSync(tmpRoot)) rmSync(tmpRoot, { recursive: true, force: true });
});

function spawnCli(opts: { stdin?: string | null }) {
  const env = { ...process.env, HOME: tmpRoot, USERPROFILE: tmpRoot };
  return Bun.spawn({
    cmd: ["bun", "run", cliPath],
    cwd: tmpRoot,
    env,
    stdin: opts.stdin === undefined ? "pipe" : opts.stdin === null ? "ignore" : "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
}

async function readAll(p: typeof process.stdout): Promise<string> {
  const stream = p as unknown as { reader(): { read(): Promise<string | null | undefined> } };
  let out = "";
  // Lee pequeños chunks hasta fin de stream
  // TextDecoder para bytes -> texto
  const dec = new TextDecoder();
  // @ts-ignore reader existe en Bun Pipe
  const reader = (p as any).getReader?.();
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      out += dec.decode(value);
    }
    return out;
  }
  return out;
}

async function drainStdoutText(p: any): Promise<string> {
  const text = await new Response(p).text();
  return text;
}

describe("input (integración vía CLI)", () => {
  it("stdin cerrado -> EOFError -> goodbye graceful", async () => {
    const p = spawnCli({ stdin: null });
    const code = await p.exited;
    const out = await drainStdoutText(p.stdout);
    expect(out).toContain("Hasta pronto");
    expect(code).toBe(0);
  });

  it("opción 9 cierra limpio tras leer '9\\n'", async () => {
    const p = spawnCli({ stdin: "9\n" });
    // Necesitamos alimentar el pipe desde el padre
    if (p.stdin && typeof p.stdin.write === "function") {
      p.stdin.write("9\n");
      p.stdin.end?.();
    }
    const code = await p.exited;
    const out = await drainStdoutText(p.stdout);
    expect(out).toContain("WEATHER CLI");
    expect(out).toContain("Hasta pronto");
    // No debe mostrar "opción no válida" en este flujo
    expect(out).not.toContain("Opción no válida");
    expect(code).toBe(0);
  });

  it("opción inválida muestra error y vuelve a pedir", async () => {
    const p = spawnCli({ stdin: "X\n9\n" });
    if (p.stdin && typeof p.stdin.write === "function") {
      p.stdin.write("X\n9\n");
      p.stdin.end?.();
    }
    const code = await p.exited;
    const out = await drainStdoutText(p.stdout);
    expect(out).toContain("Opción no válida");
    expect(out).toContain("Hasta pronto");
    expect(code).toBe(0);
  });
});