import { dispatch } from "./actions/index.ts";
import { EOFError, promptOption } from "./presentation/input.ts";
import { printMenu } from "./presentation/menu.ts";
import { loadConfig } from "./storage/settingsStorage.ts";

const cfg = await loadConfig();

let running = true;
try {
  while (running) {
    printMenu(cfg);
    const option = promptOption();
    running = await dispatch(option, cfg);
  }
} catch (e) {
  if (!(e instanceof EOFError)) throw e;
  console.log("\n  ¡Hasta pronto!");
}