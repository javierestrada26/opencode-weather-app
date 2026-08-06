import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { City, Config } from "../../src/types/City.ts";
import { makeInputState, type SettingsState } from "../_helpers/mocks.ts";

const inputState = makeInputState();
const settingsState: SettingsState = { saveConfigCalls: 0, savedCfgs: [] };

const apiState: {
  geocode: City[];
  forecast: number | null;
  forecastCalls: number;
} = { geocode: [], forecast: 15, forecastCalls: 0 };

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

await mock.module("../../src/api/geocoding.ts", () => ({
  geocodeMany: async () => apiState.geocode,
  geocode: async () => null,
}));

await mock.module("../../src/api/weather.ts", () => ({
  forecastForCity: async (_c: City, unit: "celsius" | "fahrenheit") => {
    apiState.forecastCalls++;
    return apiState.forecast === null ? null : { temperature: apiState.forecast, unit };
  },
  forecast: async () => null,
  forecast7: async () => null,
}));

const { addCityAction } = await import("../../src/actions/addCity.ts");

let logSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  inputState.promptQueue.length = 0;
  inputState.promptCalls = 0;
  inputState.pauseCalls = 0;
  settingsState.saveConfigCalls = 0;
  settingsState.savedCfgs.length = 0;
  apiState.geocode = [];
  apiState.forecast = 15;
  apiState.forecastCalls = 0;
  logSpy = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

function out(): string {
  return logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
}

describe("addCityAction - flujos", () => {
  it("nombre vacío -> operación cancelada", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push(""); // nombre
    await addCityAction(cfg);
    expect(out()).toContain("Operación cancelada");
    expect(settingsState.saveConfigCalls).toBe(0);
    expect(cfg.cities).toEqual([]);
  });

  it("nombre ya existe (case-insensitive) -> duplicado", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [{ name: "Madrid", lat: 0, lon: 0 }],
      unit: "celsius",
    };
    inputState.promptQueue.push("madrid");
    await addCityAction(cfg);
    expect(out()).toContain("ya está en tu lista");
    expect(settingsState.saveConfigCalls).toBe(0);
  });

  it("geocodeMany vacío -> 'No se encontró'", async () => {
    apiState.geocode = [];
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push("NonExistent");
    await addCityAction(cfg);
    expect(out()).toContain("No se encontró");
    expect(settingsState.saveConfigCalls).toBe(0);
  });

  it("1 candidato -> agrega directo, saveConfig, fetch forecast", async () => {
    apiState.geocode = [{ name: "Madrid", lat: 40.4, lon: -3.7, country: "España" }];
    apiState.forecast = 18.5;
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push("Madrid");
    await addCityAction(cfg);
    expect(cfg.cities).toHaveLength(1);
    expect(cfg.cities[0]?.name).toBe("Madrid");
    expect(settingsState.saveConfigCalls).toBe(1);
    expect(apiState.forecastCalls).toBe(1);
    expect(out()).toContain("Agregada");
    expect(out()).toContain("Madrid");
    expect(out()).toContain("18.5°C");
  });

  it("varios candidatos, índice inválido -> error", async () => {
    apiState.geocode = [
      { name: "Madrid", lat: 1, lon: 1 },
      { name: "Madrid", lat: 2, lon: 2, country: "USA" },
    ];
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push("Madrid", "99");
    await addCityAction(cfg);
    expect(out()).toContain("Selección inválida");
    expect(settingsState.saveConfigCalls).toBe(0);
    expect(apiState.forecastCalls).toBe(0);
    expect(cfg.cities).toEqual([]);
  });

  it("varios candidatos, índice válido -> agrega el seleccionado", async () => {
    apiState.geocode = [
      { name: "Madrid", lat: 1, lon: 1 },
      { name: "Madrid", lat: 2, lon: 2, country: "USA" },
    ];
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push("Madrid", "2");
    await addCityAction(cfg);
    expect(cfg.cities).toHaveLength(1);
    expect(cfg.cities[0]?.lat).toBe(2);
    expect(settingsState.saveConfigCalls).toBe(1);
    expect(apiState.forecastCalls).toBe(1);
    expect(out()).toContain("Agregada");
  });

  it("chosen.name ya está en la lista -> duplicado (post-selección)", async () => {
    // El prompt input "OtroNombre" pasa el chequeo findCity, pero geocodeMany
    // devuelve una City con name "Madrid" ya presente en cfg.
    apiState.geocode = [{ name: "Madrid", lat: 9, lon: 9 }];
    const cfg: Config = {
      defaultCity: null,
      cities: [{ name: "Madrid", lat: 0, lon: 0 }],
      unit: "celsius",
    };
    inputState.promptQueue.push("OtroNombre");
    await addCityAction(cfg);
    expect(out()).toContain("ya está en tu lista");
    expect(settingsState.saveConfigCalls).toBe(0);
    expect(apiState.forecastCalls).toBe(0);
    expect(cfg.cities).toHaveLength(1);
  });

  it("forecastForCity null -> agrega pero sin temperatura en output", async () => {
    apiState.geocode = [{ name: "Madrid", lat: 1, lon: 1 }];
    apiState.forecast = null;
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    inputState.promptQueue.push("Madrid");
    await addCityAction(cfg);
    expect(cfg.cities).toHaveLength(1);
    expect(settingsState.saveConfigCalls).toBe(1);
    expect(out()).toContain("Agregada: Madrid");
    expect(out()).not.toContain("°C");
  });
});