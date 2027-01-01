import { chapter1031 } from "@/content/chapters/103.1";

export const sandboxDirectory = "/home/student";
export const sandboxEnvironment = chapter1031.lab.environment;

export const sandboxCommands = [
  "ls -la /etc",
  "cat /etc/passwd | grep root | cut -d: -f1",
  "find /etc -name \"host*\"",
  "ps aux",
] as const;
