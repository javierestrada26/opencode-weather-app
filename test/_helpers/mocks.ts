// Tipos compartidos para los tests de acciones.
export type InputState = {
  promptQueue: string[];
  pauseCalls: number;
  promptCalls: number;
  promptOptionCalls: number;
};

export function makeInputState(): InputState {
  return { promptQueue: [], pauseCalls: 0, promptCalls: 0, promptOptionCalls: 0 };
}

export type SettingsState = {
  saveConfigCalls: number;
  savedCfgs: Array<unknown>;
};