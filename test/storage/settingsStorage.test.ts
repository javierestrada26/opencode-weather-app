import { afterAll, beforeAll, beforeEach, describe, expect, it, mock } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Config } from "../../src/types/City.ts";

// settingsStorage calcula CONFIG_DIR/CONFIG_FILE en tiempo de carga usando
// homedir(). Para no tocar el HOME real, mockeamos node:os una sola vez (con
// un tmpRoot persistente) y dejamos el módulo cargado para toda la suite.
// Cada test limpia el directorio interno antes de arrancar.
const tmpRoot = mkdtempSync(join(tmpdir(), "weather-test-"));
import type * as SType from "../../src/storage/settingsStorage.ts";
let settings: typeof SType;

beforeAll(async () => {
  mock.module("node:os", () => ({ homedir: () => tmpRoot }));
  settings = await import("../../src/storage/settingsStorage.ts");
});

afterAll(() => {
  mock.restore();
  if (existsSync(tmpRoot)) rmSync(tmpRoot, { recursive: true, force: true });
});

beforeEach(() => {
  // Limpia el config.json existente (deja la carpeta).
  const dir = join(tmpRoot, ".weather-cli");
  const file = join(dir, "config.json");
  if (existsSync(file)) rmSync(file, { force: true });
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

describe("getConfigPath", () => {
  it("devuelve ~/.weather-cli/config.json con el homedir mockeado", () => {
    expect(settings.getConfigPath()).toBe(join(tmpRoot, ".weather-cli", "config.json"));
  });
});

describe("loadConfig", () => {
  it("devuelve config por defecto cuando el archivo no existe", async () => {
    // borramos el archivo explícitamente para este caso
    rmSync(join(tmpRoot, ".weather-cli", "config.json"), { force: true });
    const cfg = await settings.loadConfig();
    expect(cfg.defaultCity).toBeNull();
    expect(cfg.cities).toEqual([]);
    expect(cfg.unit).toBe("celsius");
  });

  it("parsea un config válido", async () => {
    const data = {
      defaultCity: { name: "Madrid", lat: 40.4, lon: -3.7, country: "España" },
      cities: [{ name: "Madrid", lat: 40.4, lon: -3.7 }],
      unit: "fahrenheit",
    };
    writeFileSync(settings.getConfigPath(), JSON.stringify(data));
    const cfg = await settings.loadConfig();
    expect(cfg.unit).toBe("fahrenheit");
    expect(cfg.cities).toHaveLength(1);
    expect(cfg.defaultCity?.name).toBe("Madrid");
  });

  it("si unit falta o es inválida, fuerza celsius", async () => {
    writeFileSync(settings.getConfigPath(), JSON.stringify({ unit: "kelvin", cities: "no-array" }));
    const cfg = await settings.loadConfig();
    expect(cfg.unit).toBe("celsius");
    expect(cfg.cities).toEqual([]);
  });

  it("si el JSON está malformado, devuelve default", async () => {
    writeFileSync(settings.getConfigPath(), "{no es json");
    const cfg = await settings.loadConfig();
    expect(cfg.cities).toEqual([]);
    expect(cfg.unit).toBe("celsius");
    expect(cfg.defaultCity).toBeNull();
  });
});

describe("saveConfig", () => {
  it("crea el directorio y escribe el archivo JSON", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [{ name: "Madrid", lat: 40.4, lon: -3.7 }],
      unit: "celsius",
    };
    await settings.saveConfig(cfg);
    const p = settings.getConfigPath();
    expect(existsSync(p)).toBe(true);
    const text = await Bun.file(p).text();
    expect(JSON.parse(text)).toEqual(cfg);
  });

  it("roundtrip: lo guardado es lo que loadConfig devuelve", async () => {
    const cfg: Config = {
      defaultCity: { name: "Madrid", lat: 40.4, lon: -3.7, country: "España", admin1: "CM" },
      cities: [{ name: "Madrid", lat: 40.4, lon: -3.7 }],
      unit: "fahrenheit",
    };
    await settings.saveConfig(cfg);
    const loaded = await settings.loadConfig();
    expect(loaded).toEqual(cfg);
  });

  it("no deja archivo .tmp colgando", async () => {
    const cfg: Config = {
      defaultCity: null,
      cities: [],
      unit: "celsius",
    };
    await settings.saveConfig(cfg);
    const tmp = settings.getConfigPath() + ".tmp";
    expect(existsSync(tmp)).toBe(false);
  });
});

describe("toggleUnit", () => {
  it("celsius -> fahrenheit", () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "celsius" };
    expect(settings.toggleUnit(cfg)).toBe("fahrenheit");
    expect(cfg.unit).toBe("fahrenheit");
  });

  it("fahrenheit -> celsius", () => {
    const cfg: Config = { defaultCity: null, cities: [], unit: "fahrenheit" };
    expect(settings.toggleUnit(cfg)).toBe("celsius");
    expect(cfg.unit).toBe("celsius");
  });
});

describe("DEFAULT_CONFIG", () => {
  it("tiene expected defaults", () => {
    expect(settings.DEFAULT_CONFIG.unit).toBe("celsius");
    expect(settings.DEFAULT_CONFIG.defaultCity).toBeNull();
  });
});