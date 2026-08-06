import type { Config } from "../types/City.ts";
import { pause } from "../presentation/input.ts";
import { err } from "../presentation/output.ts";
import { addCityAction } from "./addCity.ts";
import { forecast7Action } from "./forecast7.ts";
import { getWeatherAll, getWeatherDefault } from "./getWeather.ts";
import { removeCityAction } from "./removeCity.ts";
import { setDefaultCityAction } from "./setDefaultCity.ts";
import { settingsAction } from "./settings.ts";

export async function dispatch(option: string, cfg: Config): Promise<boolean> {
  switch (option) {
    case "1":
      await getWeatherDefault(cfg);
      return true;
    case "2":
      await getWeatherAll(cfg);
      return true;
    case "3":
      await addCityAction(cfg);
      return true;
    case "4":
      await removeCityAction(cfg);
      return true;
    case "5":
      await setDefaultCityAction(cfg);
      return true;
    case "6":
      await forecast7Action(cfg);
      return true;
    case "8":
      await settingsAction(cfg);
      return true;
    case "9":
      console.log("  ¡Hasta pronto!");
      return false;
    default:
      console.log(err("  Opción no válida."));
      pause();
      return true;
  }
}