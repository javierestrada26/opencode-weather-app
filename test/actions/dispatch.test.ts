import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { Config } from "../../src/types/City.ts";

// Para no contaminar otros tests que importan los módulos fuente de las
// acciones, no mockeamos actions/*.ts aquí. En su lugar mockeamos las
// dependencias profundas (input pause, settingsStorage, api/*) y dejamos que
// dispatch enrute a las acciones reales, las cuales harán early-return con
// cfg vacío.

const state = {
  cfgUnit: "celsius" as "celsius" | "fahrenheit",
  saveConfigCalls: 0,
  pauseCalls: 0,
};

await mock.module("../../src/presentation/input.ts", () => ({
  prompt: () => "",
  pause: () => { state.pauseCalls++; },
  promptOption: () => "",
  EOFError: class EOFError extends Error {},
}));

await mock.module("../../src/storage/settingsStorage.ts", () => ({
  saveConfig: async (cfg: Config) => {
    state.saveConfigCalls++;
    state.cfgUnit = cfg.unit;
  },
  toggleUnit: (cfg: Config) => {
    cfg.unit = cfg.unit === "celsius" ? "fahrenheit" : "celsius";
    return cfg.unit;
  },
  loadConfig: async () => ({ defaultCity: null, cities: [], unit: "celsius" }),
  DEFAULT_CONFIG: { defaultCity: null, cities: [], unit: "celsius" },
  getConfigPath: () => "",
}));

await mock.module("../../src/api/geocoding.ts", () => ({
  geocodeMany: async () => [],
  geocode: async () => null,
}));

await mock.module("../../src/api/weather.ts", () => ({
  forecast: async () => null,
  forecastForCity: async () => null,
  forecast7: async () => null,
}));

const { dispatch } = await import("../../src/actions/index.ts");

let logSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  state.saveConfigCalls = 0;
  state.pauseCalls = 0;
  state.cfgUnit = "celsius";
  logSpy = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

function cfg(): Config {
  return { defaultCity: null, cities: [], unit: "celsius" };
}

describe("dispatch", () => {
  it("'1' -> getWeatherDefault (early return), true", async () => {
    expect(await dispatch("1", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("No hay ciudad default"))).toBe(true);
  });

  it("'2' -> getWeatherAll", async () => {
    expect(await dispatch("2", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("No hay ciudades"))).toBe(true);
  });

  it("'3' -> addCityAction (sin input -> cancela)", async () => {
    expect(await dispatch("3", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("Buscar y agregar"))).toBe(true);
  });

  it("'4' -> removeCityAction", async () => {
    expect(await dispatch("4", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("Eliminar"))).toBe(true);
  });

  it("'5' -> setDefaultCityAction", async () => {
    expect(await dispatch("5", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("Establecer ciudad default"))).toBe(true);
  });

  it("'6' -> forecast7Action", async () => {
    expect(await dispatch("6", cfg())).toBe(true);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("Pronóstico"))).toBe(true);
  });

  it("'8' -> settingsAction -> toggleUnit + saveConfig", async () => {
    const c = cfg();
    expect(await dispatch("8", c)).toBe(true);
    expect(c.unit).toBe("fahrenheit");
    expect(state.saveConfigCalls).toBe(1);
    expect(state.cfgUnit).toBe("fahrenheit");
  });

  it("'9' -> despide y retorna false", async () => {
    const r = await dispatch("9", cfg());
    expect(r).toBe(false);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).includes("Hasta pronto"))).toBe(true);
  });

  it("'7' y basura -> default: err + pause, true", async () => {
    const r = await dispatch("7", cfg());
    expect(r).toBe(true);
    expect(state.pauseCalls).toBe(1);
    expect(logSpy.mock.calls.some((c: unknown[]) => String(c[0]).toLowerCase().includes("no v"))).toBe(true);
  });
});