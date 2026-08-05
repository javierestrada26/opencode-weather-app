import { readSync } from "node:fs";
import type { Config } from "./types.ts";
import { unitSymbol } from "./storage.ts";

const LINE = "════════════════════════════════════════";

export class EOFError extends Error {
  constructor() {
    super("EOF");
    this.name = "EOFError";
  }
}

let stdinBuffer = "";

function readLine(): string {
  while (!stdinBuffer.includes("\n")) {
    const buf = Buffer.alloc(1024);
    let n: number;
    try {
      n = readSync(process.stdin.fd, buf, 0, 1024, null);
    } catch {
      throw new EOFError();
    }
    if (n <= 0) {
      if (stdinBuffer.length > 0) {
        const line = stdinBuffer;
        stdinBuffer = "";
        return line;
      }
      throw new EOFError();
    }
    stdinBuffer += buf.subarray(0, n).toString("utf8");
  }
  const idx = stdinBuffer.indexOf("\n");
  const line = stdinBuffer.slice(0, idx);
  stdinBuffer = stdinBuffer.slice(idx + 1);
  return line;
}

export function printMenu(cfg: Config): void {
  const unit = unitSymbol(cfg.unit);
  console.log(LINE);
  console.log("         WEATHER CLI");
  console.log(LINE);
  console.log("  1. Clima de ciudad default");
  console.log(`  2. Clima de todas las ciudades (${cfg.cities.length})`);
  console.log("  3. Buscar y agregar ciudad");
  console.log("  4. Eliminar ciudad");
  console.log("  5. Establecer ciudad default");
  console.log(`  8. Ajustes (${unit})`);
  console.log("  9. Salir");
  console.log(LINE);
}

export function prompt(message: string): string {
  process.stdout.write(message);
  return readLine().replace(/\r$/, "").trim();
}

export function promptOption(): string {
  return prompt("  Selecciona una opción: ");
}

export function clearScreen(): void {
  console.clear();
}