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

const { removeCityAction } = await import("../../src/actions/removeCity.ts");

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

describe("removeCityAction", () => {
  it("lista vacía -> error y pause, no carga config", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await removeCityAction(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("No hay ciudades");
    expect(settingsState.saveConfigCalls).toBe(0);
    expect(inputState.pauseCalls).toBe(1);
  });

  it("índice inválido -> error, no guarda", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [{ name: "A", lat: 0, lon: 0 }],
      unit: "celsius",
    };
    inputState.promptQueue.push("99");
    await removeCityAction(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Selección inválida");
    expect(settingsState.saveConfigCalls).toBe(0);
    expect(cfg.cities).toHaveLength(1);
  });

  it("índice válido -> elimina, guarda config, ok", async () => {
    const a: City = { name: "A", lat: 1, lon: 1 };
    const b: City = { name: "B", lat: 2, lon: 2 };
    const cfg: Config = { defaultCity: null, cities: [a, b], unit: "celsius" };
    inputState.promptQueue.push("1");
    await removeCityAction(cfg);
    expect(cfg.cities).toEqual([b]);
    expect(settingsState.saveConfigCalls).toBe(1);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Eliminada");
  });

  it("remover la default limpia cfg.defaultCity", async () => {
    const def: City = { name: "Madrid", lat: 0, lon: 0 };
    const cfg: Config = { defaultCity: def, cities: [def], unit: "celsius" };
    inputState.promptQueue.push("1");
    await removeCityAction(cfg);
    expect(cfg.defaultCity).toBeNull();
    expect(settingsState.saveConfigCalls).toBe(1);
  });
});