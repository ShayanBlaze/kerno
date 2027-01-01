import type { CommandImplementation } from "@/lib/vfs/types";

export type ManualMetadata = {
  name: string;
  summary: string;
  synopsis: string;
  options: readonly string[];
};

const filePages: Record<string, { section: number; summary: string; body: string }> = {
  passwd: { section: 5, summary: "the password file", body: "/etc/passwd contains one line per account: login, password placeholder, UID, GID, description, home directory, and login shell." },
  group: { section: 5, summary: "the group file", body: "/etc/group contains one line per group: name, password placeholder, GID, and member list." },
  fstab: { section: 5, summary: "static information about the filesystems", body: "/etc/fstab describes filesystems, mount points, types, options, dump and pass numbers." },
  hosts: { section: 5, summary: "static table lookup for hostnames", body: "/etc/hosts maps IP addresses to host names and aliases." },
};

function pageFor(meta: ManualMetadata, section = 1): string {
  return `${meta.name.toUpperCase()}(${section})\n\nNAME\n  ${meta.name} - ${meta.summary}\n\nSYNOPSIS\n  ${meta.synopsis}\n\nOPTIONS\n${meta.options.map((option) => `  ${option}`).join("\n")}\n`;
}

export function createManualCommands(metadata: readonly ManualMetadata[]): { man: CommandImplementation; whatis: CommandImplementation; apropos: CommandImplementation } {
  const lookup = (name: string, section: number | null): string | null => {
    if (section === 1 || section === null) {
      const command = metadata.find((item) => item.name === name);
      if (command) return pageFor(command, 1);
      if (name === "passwd") return pageFor({ name: "passwd", summary: "change user password", synopsis: "passwd [user]", options: [] }, 1);
    }
    if ((section === 5 || section === null) && filePages[name]) {
      const page = filePages[name];
      return `${name.toUpperCase()}(5)\n\nNAME\n  ${name} - ${page.summary}\n\nDESCRIPTION\n  ${page.body}\n`;
    }
    return null;
  };
  const oneLines = (name: string): string[] => {
    const lines: string[] = [];
    const command = metadata.find((item) => item.name === name);
    if (command) lines.push(`${name} (1)             - ${command.summary}`);
    if (name === "passwd" && !command) lines.push("passwd (1)             - change user password");
    if (filePages[name]) lines.push(`${name} (5)             - ${filePages[name].summary}`);
    return lines;
  };

  const apropos: CommandImplementation = (args, context) => {
    const word = args[0];
    if (!word) { context.err("apropos: missing keyword\n"); return { exitCode: 1 }; }
    const names = new Set([...metadata.map((item) => item.name), ...Object.keys(filePages), "passwd"]);
    const lines = Array.from(names).filter((name) => name.includes(word)).flatMap((name) => oneLines(name));
    if (lines.length === 0) { context.out(`${word}: nothing appropriate.\n`); return { exitCode: 1 }; }
    context.out(`${lines.join("\n")}\n`);
    return { exitCode: 0 };
  };
  const whatis: CommandImplementation = (args, context) => {
    if (args.length === 0) { context.err("whatis: missing operand\n"); return { exitCode: 1 }; }
    let status = 0;
    for (const name of args) {
      const lines = oneLines(name);
      if (lines.length > 0) context.out(`${lines.join("\n")}\n`);
      else { context.out(`${name}: nothing appropriate.\n`); status = 1; }
    }
    return { exitCode: status };
  };
  const man: CommandImplementation = (args, context) => {
    if (args[0] === "-k") return context.execute(["apropos", ...args.slice(1)], context) === 0 ? { exitCode: 0 } : { exitCode: 1 };
    if (args[0] === "-f") return context.execute(["whatis", ...args.slice(1)], context) === 0 ? { exitCode: 0 } : { exitCode: 1 };
    const section = args.length >= 2 && /^\d+$/.test(args[0]) ? Number(args[0]) : null;
    const name = section === null ? args[0] : args[1];
    if (!name) { context.err("What manual page do you want?\n"); return { exitCode: 1 }; }
    const page = lookup(name, section);
    if (!page) { context.err(`No manual entry for ${name}${section === null ? "" : ` in section ${section}`}\n`); return { exitCode: 1 }; }
    context.out(page);
    return { exitCode: 0 };
  };
  return { man, whatis, apropos };
}
