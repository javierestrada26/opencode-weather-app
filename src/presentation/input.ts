import { readSync } from "node:fs";
import { dim } from "../utils/colors.ts";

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

export function prompt(message: string): string {
  process.stdout.write(dim(message));
  return readLine().replace(/\r$/, "").trim();
}

export function promptOption(): string {
  return prompt("  Selecciona una opción: ");
}

export function pause(): void {
  prompt(dim("\n  Presiona Enter para continuar..."));
}