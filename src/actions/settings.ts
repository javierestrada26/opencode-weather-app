import { pause } from "../presentation/input.ts";
import { ok } from "../presentation/output.ts";
import { saveConfig, toggleUnit } from "../storage/settingsStorage.ts";
import { unitSymbol } from "../utils/format.ts";
import { cyan } from "../utils/colors.ts";
import type { Config } from "../types/City.ts";

export async function settingsAction(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Ajustes de unidades ---"));
  const newUnit = toggleUnit(cfg);
  await saveConfig(cfg);
  console.log(ok(`  Unidad cambiada a ${unitSymbol(newUnit)}.`));
  pause();
}