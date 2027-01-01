export type Redirection = {
  op: ">" | ">>" | "<" | "2>" | "2>>" | "2>&1" | "1>" | "1>>" | ">&2" | "&>";
  target: string | null;
};

export type SimpleCommandAst = {
  words: string[];
  redirections: Redirection[];
};

export type PipelineAst = {
  commands: SimpleCommandAst[];
};

export type SequenceItem = {
  pipeline: PipelineAst;
  connector: ";" | "&&" | "||" | null;
};

export type ParseResult =
  | { ok: true; sequence: SequenceItem[] }
  | { ok: false; message: string; exitCode: number };

const unsupported: ParseResult = {
  ok: false,
  message: "bash: syntax not supported in this simulator\n",
  exitCode: 2,
};

function syntax(message: string): ParseResult {
  return { ok: false, message, exitCode: 2 };
}

type Token =
  | { type: "word"; value: string }
  | { type: "op"; value: ";" | "&&" | "||" | "|" }
  | { type: "redir"; value: Redirection["op"] };

function isHistoryExpansion(line: string, index: number): boolean {
  const next = line[index + 1];
  return next !== undefined && !/[\s"'=;|&]/.test(next);
}

function tokenize(line: string): Token[] | ParseResult {
  const tokens: Token[] = [];
  let word = "";
  let quote: "single" | "double" | null = null;
  let wordStart = true;

  const pushWord = () => {
    if (word.length > 0) {
      tokens.push({ type: "word", value: word });
      word = "";
    }
    wordStart = true;
  };
  const pushOp = (value: ";" | "&&" | "||" | "|") => {
    pushWord();
    tokens.push({ type: "op", value });
  };
  const pushRedir = (value: Redirection["op"]) => {
    if ((value.startsWith("1") || value.startsWith("2")) && /^\d+$/.test(word)) {
      word = "";
    }
    pushWord();
    tokens.push({ type: "redir", value });
    wordStart = false;
  };

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (quote === "single") {
      word += char;
      if (char === "'") quote = null;
      continue;
    }

    if (quote === "double") {
      if (char === "\\" && next !== undefined && ["$", '"', "\\", "`", "!"].includes(next)) {
        word += char + next;
        index += 1;
        continue;
      }
      if (char === "`" || (char === "$" && next === "(") || (char === "!" && isHistoryExpansion(line, index))) {
        return unsupported;
      }
      word += char;
      if (char === '"') quote = null;
      continue;
    }

    if (/\s/.test(char)) {
      pushWord();
      continue;
    }
    if (char === "#" && wordStart && word.length === 0) {
      break;
    }
    if (char === "'") {
      quote = "single";
      word += char;
      wordStart = false;
      continue;
    }
    if (char === '"') {
      quote = "double";
      word += char;
      wordStart = false;
      continue;
    }
    if (char === "\\") {
      if (next === undefined) return syntax("bash: unexpected end of line\n");
      word += char + next;
      index += 1;
      wordStart = false;
      continue;
    }
    if (char === "`" || (char === "$" && next === "(") || char === "(" || char === ")" || (char === "!" && isHistoryExpansion(line, index))) {
      return unsupported;
    }
    if (char === "$" && next !== undefined && (/\d/.test(next) || "@*#!-".includes(next))) {
      return unsupported;
    }

    if (char === ";") {
      pushOp(";");
      continue;
    }
    if (char === "|") {
      pushOp(next === "|" ? "||" : "|");
      if (next === "|") index += 1;
      continue;
    }
    if (char === "&") {
      if (next === "&") {
        pushOp("&&");
        index += 1;
        continue;
      }
      if (next === ">") {
        pushRedir("&>");
        index += 1;
        continue;
      }
      return unsupported;
    }
    if (char === "<") {
      if (next === "<") return unsupported;
      pushRedir("<");
      continue;
    }
    if (char === ">") {
      let fd = "";
      if (/^\d+$/.test(word)) {
        fd = word;
        word = "";
      }
      if (next === "&") {
        const target = line[index + 2];
        if (target === "1" || target === "2") {
          pushRedir(`${fd || "1"}>&${target}` as Redirection["op"]);
          index += 2;
          continue;
        }
        return unsupported;
      }
      if (next === ">") {
        pushRedir(`${fd || "1"}>>` as Redirection["op"]);
        index += 1;
      } else {
        pushRedir(`${fd || "1"}>` as Redirection["op"]);
      }
      continue;
    }

    word += char;
    wordStart = false;
  }

  if (quote !== null) {
    return syntax("bash: unexpected EOF while looking for matching quote\n");
  }
  pushWord();
  return tokens;
}

export function parseLine(line: string): ParseResult {
  const tokens = tokenize(line);
  if (!Array.isArray(tokens)) return tokens;
  if (tokens.length === 0) return { ok: true, sequence: [] };

  const pipelines: PipelineAst[] = [];
  const connectors: Array<";" | "&&" | "||"> = [];
  let pipelineCommands: SimpleCommandAst[] = [];
  let command: SimpleCommandAst = { words: [], redirections: [] };

  const hasContent = () => command.words.length > 0 || command.redirections.length > 0;
  const finishCommand = (): boolean => {
    if (!hasContent()) return false;
    pipelineCommands.push(command);
    command = { words: [], redirections: [] };
    return true;
  };
  const finishPipeline = (): boolean => {
    if (!finishCommand()) return false;
    pipelines.push({ commands: pipelineCommands });
    pipelineCommands = [];
    return true;
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.type === "word") {
      command.words.push(token.value);
      continue;
    }
    if (token.type === "redir") {
      const redirection: Redirection = { op: token.value, target: null };
      if (!token.value.includes("&")) {
        const target = tokens[index + 1];
        if (!target || target.type !== "word") {
          return syntax("bash: syntax error near unexpected token `newline'\n");
        }
        redirection.target = target.value;
        index += 1;
      }
      command.redirections.push(redirection);
      continue;
    }

    if (token.value === "|") {
      if (!finishCommand()) return syntax("bash: syntax error near unexpected token `|'\n");
      continue;
    }

    if (!finishPipeline()) {
      return syntax(`bash: syntax error near unexpected token \`${token.value}'\n`);
    }
    connectors.push(token.value);
  }

  if (!finishPipeline()) {
    if (pipelines.length === 0) return { ok: true, sequence: [] };
    if (connectors.length >= pipelines.length && connectors[connectors.length - 1] === ";") {
      connectors.pop();
    } else {
      return syntax("bash: syntax error near unexpected end of line\n");
    }
  }

  const sequence = pipelines.map((pipeline, index) => ({
    pipeline,
    connector: index < connectors.length ? connectors[index] : null,
  }));
  return { ok: true, sequence };
}
