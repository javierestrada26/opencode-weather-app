import type { Config } from "../types/City.ts";
import { cityLabel } from "../utils/format.ts";

export function printCitiesList(cfg: Config): void {
  cfg.cities.forEach((c, i) => {
    console.log(`  ${i + 1}. ${cityLabel(c)}`);
  });
}