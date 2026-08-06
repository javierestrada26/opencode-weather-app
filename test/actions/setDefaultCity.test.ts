import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { City, Config } from "../../src/types/City.ts";
import { makeInputState, type SettingsState } from "../_helpers/mocks.ts";

const inputState = makeInputState();
const settingsState: SettingsState = { saveConfigCalls: 0, savedCfgs: [] };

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

const { setDefaultCityAction } = await import("../../src/actions/setDefaultCity.ts");

let logSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  inputState.promptQueue.length = 0;
  inputState.promptCalls = 0;
  inputState.pauseCalls = 0;
  settingsState.saveConfigCalls = 0;
  settingsState.savedCfgs.length = 0;
  logSpy = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

describe("setDefaultCityAction", () => {
  it("sin ciudades -> error, no guarda", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await setDefaultCityAction(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No hay ciudades");
    expect(settingsState.saveConfigCalls).toBe(0);
  });

  it("marca el default actual con '(actual)' y permite cambiarlo", async () => {
    const def: City = { name: "Madrid", lat: 0, lon: 0 };
    const other: City = { name: "Lima", lat: 1, lon: 1 };
    const cfg: Config = { defaultCity: def, cities: [def, other], unit: "celsius" };
    inputState.promptQueue.push("2");
    await setDefaultCityAction(cfg);
    expect(cfg.defaultCity).toBe(other);
    expect(settingsState.saveConfigCalls).toBe(1);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("(actual)");
    expect(out).toContain("Ciudad default");
  });

  it("índice inválido -> error, no guarda", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [{ name: "A", lat: 0, lon: 0 }],
      unit: "celsius",
    };
    inputState.promptQueue.push("0");
    await setDefaultCityAction(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Selección inválida");
    expect(settingsState.saveConfigCalls).toBe(0);
  });
});