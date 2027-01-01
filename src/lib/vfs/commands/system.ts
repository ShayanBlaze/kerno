import type { CommandImplementation } from "@/lib/vfs/types";

const unameValues = {
  s: "Linux",
  n: "kerno",
  r: "6.1.0-18-amd64",
  v: "#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)",
  m: "x86_64",
  o: "GNU/Linux",
} as const;

export const unameCommand: CommandImplementation = (args, context) => {
  const flags = new Set<string>();
  for (const arg of args) {
    if (!arg.startsWith("-") || arg === "-") {
      context.err(`uname: extra operand ‘${arg}’\n`);
      return { exitCode: 1 };
    }
    for (const flag of arg.slice(1)) {
      if (flag === "a") for (const key of Object.keys(unameValues)) flags.add(key);
      else if (flag in unameValues) flags.add(flag);
      else { context.err(`uname: invalid option -- '${flag}'\n`); return { exitCode: 1 }; }
    }
  }
  if (flags.size === 0) flags.add("s");
  const output = (Object.keys(unameValues) as Array<keyof typeof unameValues>).filter((flag) => flags.has(flag)).map((flag) => unameValues[flag]).join(" ");
  context.out(`${output}\n`);
  return { exitCode: 0 };
};

export const whoamiCommand: CommandImplementation = (args, context) => {
  context.out(`${context.user.name}\n`);
  return { exitCode: 0 };
};

export const idCommand: CommandImplementation = (args, context) => {
  const name = args[0] ?? context.user.name;
  if (name === "root") context.out("uid=0(root) gid=0(root) groups=0(root)\n");
  else if (name === "student") context.out("uid=1000(student) gid=1000(student) groups=1000(student),27(sudo)\n");
  else { context.err(`id: '${name}': no such user\n`); return { exitCode: 1 }; }
  return { exitCode: 0 };
};

export const hostnameCommand: CommandImplementation = (args, context) => {
  context.out("kerno\n");
  return { exitCode: 0 };
};

function formatDate(epoch: number, format: string | undefined): string {
  const date = new Date(epoch);
  const values: Record<string, string> = {
    Y: `${date.getUTCFullYear()}`,
    m: `${date.getUTCMonth() + 1}`.padStart(2, "0"),
    d: `${date.getUTCDate()}`.padStart(2, "0"),
    H: `${date.getUTCHours()}`.padStart(2, "0"),
    M: `${date.getUTCMinutes()}`.padStart(2, "0"),
    S: `${date.getUTCSeconds()}`.padStart(2, "0"),
    F: `${date.getUTCFullYear()}-${`${date.getUTCMonth() + 1}`.padStart(2, "0")}-${`${date.getUTCDate()}`.padStart(2, "0")}`,
    T: `${`${date.getUTCHours()}`.padStart(2, "0")}:${`${date.getUTCMinutes()}`.padStart(2, "0")}:${`${date.getUTCSeconds()}`.padStart(2, "0")}`,
    "%": "%",
  };
  if (format) {
    return format.replace(/%([YmdHMSF T%])/g, (_, key: string) => values[key] ?? `%${key}`);
  }
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${days[date.getUTCDay()]} ${months[date.getUTCMonth()]} ${date.getUTCDate()} ${values.T} UTC ${date.getUTCFullYear()}`;
}

export const dateCommand: CommandImplementation = (args, context) => {
  if (args.length > 1 || (args[0] && !args[0].startsWith("+"))) {
    context.err(`date: invalid date '${args[0] ?? ""}'\n`);
    return { exitCode: 1 };
  }
  context.out(`${formatDate(context.now(), args[0]?.slice(1))}\n`);
  return { exitCode: 0 };
};

export const psCommand: CommandImplementation = (args, context) => {
  for (const arg of args) {
    if (arg === "aux" || arg === "-ef" || arg === "-e") continue;
    if (arg.startsWith("-")) {
      context.err(`ps: invalid option -- '${arg.replace(/^-+/, "")}'\n`);
      return { exitCode: 1 };
    }
    context.err(`ps: extra operand '${arg}'\n`);
    return { exitCode: 1 };
  }
  const style = args.includes("aux") ? "aux" : args.includes("-ef") ? "ef" : args.includes("-e") ? "e" : "default";
  const rows = context.processes.filter((process) => style !== "default" || process.user === context.user.name);
  if (style === "aux") {
    context.out("USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n");
    for (const row of rows) context.out(`${row.user.padEnd(11)} ${`${row.pid}`.padStart(5)} ${row.cpu.toFixed(1)}  ${row.mem.toFixed(1)}  12000  3400 ${row.tty.padEnd(8)} ${row.stat.padEnd(4)} ${row.start.padStart(5)}   ${row.time} ${row.command}\n`);
  } else if (style === "ef" || style === "e") {
    context.out("UID          PID    PPID  C STIME TTY          TIME CMD\n");
    for (const row of rows) context.out(`${row.user.padEnd(11)} ${`${row.pid}`.padStart(5)}      1  0 ${row.start} ${row.tty.padEnd(8)} ${row.time} ${row.command}\n`);
  } else {
    context.out("  PID TTY          TIME CMD\n");
    for (const row of rows) context.out(`${`${row.pid}`.padStart(5)} ${row.tty.padEnd(8)} ${row.time} ${row.command}\n`);
  }
  return { exitCode: 0 };
};

export const killCommand: CommandImplementation = (args, context) => {
  let signal = "TERM";
  const targets: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "-l") {
      context.out(" 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\n");
      return { exitCode: 0 };
    }
    if (arg === "-s") {
      index += 1;
      signal = (args[index] ?? "").replace(/^SIG/, "");
    } else if (arg.startsWith("-")) {
      signal = arg.slice(1).replace(/^SIG/, "");
    } else targets.push(arg);
  }
  if (targets.length === 0) { context.err("bash: kill: usage: kill [-s sigspec | -n signum | -sigspec] pid\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of targets) {
    const pid = Number(target);
    const process = context.processes.find((item) => item.pid === pid);
    if (!process) {
      context.err(`bash: kill: (${target}) - No such process\n`);
      status = 1;
      continue;
    }
    if (process.command.includes("bash") && signal === "TERM") continue;
    if (context.user.uid !== 0 && process.user !== context.user.name) {
      context.err(`bash: kill: (${pid}) - Operation not permitted\n`);
      status = 1;
      continue;
    }
    context.processes.splice(context.processes.indexOf(process), 1);
  }
  return { exitCode: status };
};
