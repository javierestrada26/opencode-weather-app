import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { City, Config } from "../../src/types/City.ts";
import { makeInputState, type SettingsState } from "../_helpers/mocks.ts";

const inputState = makeInputState();
const settingsState: SettingsState = { saveConfigCalls: 0, savedCfgs: [] };

const apiState: {
  forecast7: { unit: "celsius" | "fahrenheit"; daily: Array<{ date: string; tMax: number; tMin: number; weatherCode: number }> } | null;
  calls: number;
  lastCity: { lat: number | null; lon: number | null; unit: "celsius" | "fahrenheit" | null };
} = {
  forecast7: { unit: "celsius", daily: [{ date: "2024-01-01", tMax: 10, tMin: 0, weatherCode: 0 }] },
  calls: 0,
  lastCity: { lat: null, lon: null, unit: null },
};

await mock.module("../../src/presentation/input.ts", () => ({
  prompt: (_m: string) => { inputState.promptCalls++; return inputState.promptQueue.shift() ?? ""; },
  pause: () => { inputState.pauseCalls++; },
  promptOption: () => "",
  EOFError: class EOFError extends Error {},
}));

await mock.module("../../src/storage/settingsStorage.ts", () => ({
  saveConfig: async (cfg: unknown) => { settingsState.saveConfigCalls++; settingsState.savedCfgs.push(cfg); },
  toggleUnit: (cfg: { unit: "celsius" | "fahrenheit" }) => {
    cfg.unit = cfg.unit === "celsius" ? "fahrenheit" : "celsius";
    return cfg.unit;
  },
  loadConfig: async () => ({ defaultCity: null, cities: [], unit: "celsius" }),
  DEFAULT_CONFIG: { defaultCity: null, cities: [], unit: "celsius" },
  getConfigPath: () => "",
}));

await mock.module("../../src/api/weather.ts", () => ({
  forecast7: async (lat: number, lon: number, unit: "celsius" | "fahrenheit") => {
    apiState.calls++;
    apiState.lastCity = { lat, lon, unit };
    return apiState.forecast7;
  },
  forecast: async () => null,
  forecastForCity: async () => null,
}));

const { forecast7Action } = await import("../../src/actions/forecast7.ts");

let logSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  inputState.promptQueue.length = 0;
  inputState.promptCalls = 0;
  inputState.pauseCalls = 0;
  settingsState.saveConfigCalls = 0;
  settingsState.savedCfgs.length = 0;
  apiState.forecast7 = {
    unit: "celsius",
    daily: [
      { date: "2024-01-01", tMax: 10, tMin: 0, weatherCode: 0 },
      { date: "2024-01-02", tMax: 20, tMin: 5, weatherCode: 3 },
    ],
  };
  apiState.calls = 0;
  apiState.lastCity = { lat: null, lon: null, unit: null };
  logSpy = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

describe("forecast7Action", () => {
  it("sin ciudades -> error y pause", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await forecast7Action(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No hay ciudades");
    expect(inputState.pauseCalls).toBe(1);
  });

  it("una sola ciudad: atajo, no pide selección", async () => {
    const c: City = { name: "Madrid", lat: 40.4, lon: -3.7 };
    const cfg: Config = { defaultCity: c, cities: [c], unit: "celsius" };
    await forecast7Action(cfg);
    expect(inputState.promptCalls).toBe(0);
    expect(apiState.lastCity).toEqual({ lat: 40.4, lon: -3.7, unit: "celsius" });
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Madrid");
    expect(out).toContain("2024-01-01");
    expect(out).toContain("10.0°C");
    expect(out).toContain("Despejado");
  });

  it("varias ciudades: pide índice, elige válido", async () => {
    const a: City = { name: "A", lat: 1, lon: 1 };
    const b: City = { name: "B", lat: 2, lon: 2 };
    const cfg: Config = { defaultCity: null, cities: [a, b], unit: "fahrenheit" };
    inputState.promptQueue.push("2");
    await forecast7Action(cfg);
    expect(inputState.promptCalls).toBe(1);
    expect(apiState.lastCity).toEqual({ lat: 2, lon: 2, unit: "fahrenheit" });
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("B");
  });

  it("índice inválido -> error y pause, no imprime tabla", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [
        { name: "A", lat: 0, lon: 0 },
        { name: "B", lat: 1, lon: 1 },
      ],
      unit: "celsius",
    };
    inputState.promptQueue.push("zzz");
    await forecast7Action(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Selección inválida");
    expect(out).not.toContain("Fecha");
  });

  it("forecast7 devuelve null -> error", async () => {
    apiState.forecast7 = null;
    const c: City = { name: "A", lat: 0, lon: 0 };
    const cfg: Config = { defaultCity: null, cities: [c], unit: "celsius" };
    await forecast7Action(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No se pudo obtener el pronóstico");
  });

  it("forecast7 con daily vacío -> error", async () => {
    apiState.forecast7 = { unit: "celsius", daily: [] };
    const c: City = { name: "A", lat: 0, lon: 0 };
    const cfg: Config = { defaultCity: null, cities: [c], unit: "celsius" };
    await forecast7Action(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No se pudo obtener el pronóstico");
  });
});