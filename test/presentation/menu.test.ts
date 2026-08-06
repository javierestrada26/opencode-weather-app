import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { printMenu, clearScreen } from "../../src/presentation/menu.ts";
import type { Config } from "../../src/types/City.ts";

function makeConfig(over: Partial<Config> = {}): Config {
  return { cities: [], defaultCity: null, unit: "celsius", ...over };
}

let logSpy: ReturnType<typeof spyOn>;
let clearSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  logSpy = spyOn(console, "log").mockImplementation(() => {});
  clearSpy = spyOn(console, "clear").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  clearSpy.mockRestore();
});

describe("printMenu", () => {
  it("imprime una línea por cada entrada + 3 decorativas", () => {
    printMenu(makeConfig());
    // 3 líneas decorativas (LINE arriba, título, LINE medio... ) repasemos:
    // LINE, Título, LINE, 1, 2, 3, 4, 5, 6, 8, 9, LINE  => 12 logs
    expect(logSpy).toHaveBeenCalledTimes(12);
  });

  it("muestra el conteo de ciudades en la opción 2", () => {
    const cfg = makeConfig({
      cities: [
        { name: "Madrid", lat: 0, lon: 0 },
        { name: "Lima", lat: 0, lon: 0 },
      ],
    });
    printMenu(cfg);
    const calls = logSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.some((s: string) => s.includes("(2)"))).toBe(true);
  });

  it("muestra el símbolo de unidad en la opción 8", () => {
    printMenu(makeConfig({ unit: "fahrenheit" }));
    const calls = logSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.some((s: string) => s.includes("°F"))).toBe(true);
    expect(calls.some((s: string) => s.includes("8. Ajustes"))).toBe(true);
  });

  it("contiene título WEATHER CLI", () => {
    printMenu(makeConfig());
    const calls = logSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.some((s: string) => s.includes("WEATHER CLI"))).toBe(true);
  });

  it("no incluye la opción 7", () => {
    printMenu(makeConfig());
    const calls = logSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.some((s: string) => /7\.\s/.test(s))).toBe(false);
  });
});

describe("clearScreen", () => {
  it("invoca console.clear", () => {
    clearScreen();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });
});