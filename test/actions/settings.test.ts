import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { Config } from "../../src/types/City.ts";
import { makeInputState, type SettingsState } from "../_helpers/mocks.ts";

// Estado mutable que las fábricas de mock capturan por closure.
const inputState = makeInputState();
const settingsState: SettingsState = { saveConfigCalls: 0, savedCfgs: [] };

// Registrar mocks ANTES de importar la acción. Top-level await en Bun test OK.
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

const { settingsAction } = await import("../../src/actions/settings.ts");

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

describe("settingsAction", () => {
  it("toggle celsius->fahrenheit, guarda config y llama pause", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await settingsAction(cfg);
    expect(cfg.unit).toBe("fahrenheit");
    expect(settingsState.saveConfigCalls).toBe(1);
    expect(settingsState.savedCfgs[0]).toBe(cfg);
    expect(inputState.pauseCalls).toBe(1);
  });

  it("toggle fahrenheit->celsius", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "fahrenheit" };
    await settingsAction(cfg);
    expect(cfg.unit).toBe("celsius");
  });

  it("imprime el símbolo de unidad nueva", async () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    await settingsAction(cfg);
    const out = logSpy.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out).toContain("Unidad cambiada a °F");
  });
});