import { mkdir, writeFile, rename } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { existsSync } from "node:fs";
import type { Config } from "../types/City.ts";
import type { Unit } from "../types/Weather.ts";

const CONFIG_DIR = join(homedir(), ".weather-cli");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export const DEFAULT_CONFIG: Config = {
  defaultCity: null,
  cities: [],
  unit: "celsius",
};

export function getConfigPath(): string {
  return CONFIG_FILE;
}

export async function loadConfig(): Promise<Config> {
  try {
    if (!existsSync(CONFIG_FILE)) {
      return { ...DEFAULT_CONFIG, cities: [] };
    }
    const file = Bun.file(CONFIG_FILE);
    const data = (await file.json()) as Partial<Config>;
    return {
      defaultCity: data.defaultCity ?? null,
      cities: Array.isArray(data.cities) ? data.cities : [],
      unit: data.unit === "fahrenheit" ? "fahrenheit" : "celsius",
    };
  } catch {
    return { ...DEFAULT_CONFIG, cities: [] };
  }
}

export async function saveConfig(cfg: Config): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true });
  const tmp = CONFIG_FILE + ".tmp";
  await writeFile(tmp, JSON.stringify(cfg, null, 2), "utf8");
  await rename(tmp, CONFIG_FILE);
}

export function toggleUnit(cfg: Config): Unit {
  cfg.unit = cfg.unit === "celsius" ? "fahrenheit" : "celsius";
  return cfg.unit;
}