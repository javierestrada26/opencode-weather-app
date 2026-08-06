import { describe, expect, it } from "bun:test";

// colors.ts cachea `USE_COLOR = process.stdout.isTTY === true` al cargar el
// módulo. En un runner TTY (terminal interactiva) esto es true y aplicar ANSI;
// redirigido (pipe/CI) es false y es identidad. Forzamos false antes de
// importar para que el test sea determinista en cualquier entorno.
Object.defineProperty(process.stdout, "isTTY", { value: false, configurable: true });

const { cyan, yellow, green, red, dim, bold } = await import("../../src/utils/colors.ts");

describe("colors (sin TTY -> identidad)", () => {
  it("cyan es identidad", () => {
    expect(cyan("x")).toBe("x");
  });
  it("yellow es identidad", () => {
    expect(yellow("x")).toBe("x");
  });
  it("green es identidad", () => {
    expect(green("x")).toBe("x");
  });
  it("red es identidad", () => {
    expect(red("x")).toBe("x");
  });
  it("dim es identidad", () => {
    expect(dim("x")).toBe("x");
  });
  it("bold es identidad", () => {
    expect(bold("x")).toBe("x");
  });

  it("funciona con strings vacíos", () => {
    expect(cyan("")).toBe("");
  });
});