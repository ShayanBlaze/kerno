import type { VirtualFileSystem } from "@/lib/vfs/filesystem";

export type VfsNodeType = "file" | "directory" | "symlink";

export type VfsInode = {
  ino: number;
  type: VfsNodeType;
  mode: number;
  owner: string;
  group: string;
  mtime: number;
  links: number;
  content: string;
  entries: Map<string, VfsInode> | null;
  target: string;
};

export type VfsStat = {
  type: VfsNodeType;
  mode: number;
  owner: string;
  group: string;
  size: number;
  mtime: number;
  inode: number;
  links: number;
};

export type VfsReader = {
  exists(path: string): boolean;
  readFile(path: string): string | null;
  stat(path: string): VfsStat | null;
  listDir(path: string): string[] | null;
  isSymlink(path: string): boolean;
  readLink(path: string): string | null;
};

export type VfsUser = {
  name: string;
  uid: number;
  groups: readonly string[];
};

export type ResolvedPath = {
  inode: VfsInode;
  path: string;
};

export type ProcessInfo = {
  pid: number;
  user: string;
  command: string;
  cpu: number;
  mem: number;
  tty: string;
  stat: string;
  start: string;
  time: string;
};

export type CommandContext = {
  fs: VirtualFileSystem;
  cwd: string;
  variables: Record<string, string>;
  exportedNames: Set<string>;
  user: VfsUser;
  stdin: string;
  isTty: boolean;
  now: () => number;
  out: (text: string) => void;
  err: (text: string) => void;
  execute: (argv: string[], context: CommandContext, user?: VfsUser) => number;
  history: string[];
  xtrace: boolean;
  processes: ProcessInfo[];
};

export type CommandResult = {
  exitCode: number;
};

export type CommandImplementation = (args: string[], context: CommandContext) => CommandResult;

export type CommandKind = "builtin" | "external";

export type CommandSpec = {
  name: string;
  kind: CommandKind;
  summary: string;
  synopsis: string;
  options: readonly string[];
  run: CommandImplementation;
};
