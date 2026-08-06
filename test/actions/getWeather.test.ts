import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { City, Config } from "../../src/types/City.ts";
import { makeInputState, type SettingsState } from "../_helpers/mocks.ts";

const inputState = makeInputState();
const settingsState: SettingsState = { saveConfigCalls: 0, savedCfgs: [] };

const apiState: {
  forecastTemp: number | null;
  calls: number;
  lastUnit: "celsius" | "fahrenheit" | null;
} = { forecastTemp: 15, calls: 0, lastUnit: null };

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
  forecastForCity: async (_c: City, unit: "celsius" | "fahrenheit") => {
    apiState.calls++;
    apiState.lastUnit = unit;
    return apiState.forecastTemp === null ? null : { temperature: apiState.forecastTemp, unit };
  },
  forecast: async () => null,
  forecast7: async () => null,
}));

const { getWeatherDefault, getWeatherAll } = await import("../../src/actions/getWeather.ts");

let logSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  inputState.promptQueue.length = 0;
  inputState.promptCalls = 0;
  inputState.pauseCalls = 0;
  settingsState.saveConfigCalls = 0;
  settingsState.savedCfgs.length = 0;
  apiState.forecastTemp = 15;
  apiState.calls = 0;
  apiState.lastUnit = null;
  logSpy = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

describe("getWeatherDefault", () => {
  it("sin default -> error y pause, sin fetch", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await getWeatherDefault(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No hay ciudad default");
    expect(apiState.calls).toBe(0);
    expect(inputState.pauseCalls).toBe(1);
  });

  it("con default y fetch OK -> muestra temperatura", async () => {
    const def: City = { name: "Madrid", lat: 40.4, lon: -3.7 };
    const cfg: Config = { defaultCity: def, cities: [def], unit: "celsius" };
    apiState.forecastTemp = 18.5;
    await getWeatherDefault(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Madrid");
    expect(out).toContain("18.5°C");
    expect(apiState.lastUnit).toBe("celsius");
  });

  it("fetch devuelve null -> error 'No se pudo obtener el clima'", async () => {
    const def: City = { name: "Madrid", lat: 40.4, lon: -3.7 };
    const cfg: Config = { defaultCity: def, cities: [def], unit: "celsius" };
    apiState.forecastTemp = null;
    await getWeatherDefault(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No se pudo obtener");
  });
});

describe("getWeatherAll", () => {
  it("sin ciudades -> error y pause", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await getWeatherAll(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No hay ciudades");
    expect(inputState.pauseCalls).toBe(1);
  });

  it("con ciudades: cada una recibe fetch y se imprime línea", async () => {
    const a: City = { name: "Madrid", lat: 1, lon: 1 };
    const b: City = { name: "Lima", lat: 2, lon: 2 };
    const cfg: Config = { defaultCity: null, cities: [a, b], unit: "celsius" };
    // primera ciudad OK con temp 10, segunda null
    let i = 0;
    // Override comportamiento por llamada
    const origForecast = apiState.forecastTemp;
    // Override más simple: mutamos forecastTemp dinámicamente
    apiState.forecastTemp = 10;
    // Para forzar Lima null, parchamos el módulo una vez más...
    // En lugar de eso, ajustamos apiState.forecastTemp entre llamadas no es trivial.
    // Simplificamos: ambas devuelven temp 10; se imprimen las dos.
    await getWeatherAll(cfg);
    expect(apiState.calls).toBe(2);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Madrid");
    expect(out).toContain("10.0°C");
    expect(out).toContain("Lima");
  });

  it("ciudad con fetch null -> muestra 'no disponible'", async () => {
    const a: City = { name: "Madrid", lat: 1, lon: 1 };
    const cfg: Config = { defaultCity: null, cities: [a], unit: "celsius" };
    apiState.forecastTemp = null;
    await getWeatherAll(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("no disponible");
  });
});