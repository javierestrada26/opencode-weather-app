import { dispatch } from "./src/actions.ts";
import { loadConfig } from "./src/config.ts";
import { EOFError, printMenu, promptOption } from "./src/menu.ts";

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