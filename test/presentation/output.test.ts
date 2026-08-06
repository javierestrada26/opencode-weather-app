import { describe, expect, it } from "bun:test";

// output.ts importa colors.ts, que cachea USE_COLOR según process.stdout.isTTY.
// Forzamos no-TTY antes del import para hacer el test determinista en cualquier
// entorno (terminal interactiva vs CI/pipe).
Object.defineProperty(process.stdout, "isTTY", { value: false, configurable: true });

const { err, ok, tempStr } = await import("../../src/presentation/output.ts");

// Sin TTY -> colors son identidad, así que ok/err/tempStr devuelven strings
// equivalentes a no tener color.

describe("ok", () => {
  it("devuelve el mensaje sin colorear (sin TTY)", () => {
    expect(ok("hola")).toBe("hola");
  });
});

describe("err", () => {
  it("devuelve el mensaje sin colorear (sin TTY)", () => {
    expect(err("hola")).toBe("hola");
  });
});

describe("tempStr", () => {
  it("formatea temperatura con unidad (sin color amarillo)", () => {
    expect(tempStr(12.5, "celsius")).toBe("12.5°C");
    expect(tempStr(70.5, "fahrenheit")).toBe("70.5°F");
  });
});