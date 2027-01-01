const REGEX_SPECIALS = "^$.|?*+()[]{}\\";

export function escapeRegexChar(char: string): string {
  return REGEX_SPECIALS.includes(char) ? `\\${char}` : char;
}

export function globSource(pattern: string, mask?: boolean[]): string {
  let source = "";
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    const active = mask ? mask[index] === true : true;
    if (active && char === "*") source += ".*";
    else if (active && char === "?") source += ".";
    else source += escapeRegexChar(char);
  }
  return source;
}

export function globToRegex(pattern: string, mask?: boolean[]): RegExp {
  return new RegExp(`^${globSource(pattern, mask)}$`);
}
