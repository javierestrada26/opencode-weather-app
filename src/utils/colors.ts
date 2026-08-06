const USE_COLOR = process.stdout.isTTY === true;

type StyleFn = (text: string) => string;

function make(code: string): StyleFn {
  return (text: string) => (USE_COLOR ? `${code}${text}\x1b[0m` : text);
}

export const cyan = make("\x1b[36m");
export const yellow = make("\x1b[33m");
export const green = make("\x1b[32m");
export const red = make("\x1b[31m");
export const dim = make("\x1b[2m");
export const bold = make("\x1b[1m");