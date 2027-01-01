import type { ResolvedPath, VfsInode, VfsReader, VfsStat, VfsUser } from "@/lib/vfs/types";

export class VfsError extends Error {
  code: string;
  path: string;

  constructor(code: string, message: string, path = "") {
    super(message);
    this.name = "VfsError";
    this.code = code;
    this.path = path;
  }
}

export const ROOT: VfsUser = { name: "root", uid: 0, groups: ["root"] };
export const STUDENT: VfsUser = { name: "student", uid: 1000, groups: ["student", "sudo"] };

const encoder = new TextEncoder();

export function byteLength(text: string): number {
  return encoder.encode(text).length;
}

type MakeNodeOptions = {
  mode: number;
  owner?: string;
  group?: string;
  mtime: number;
  content?: string;
  target?: string;
  type: "file" | "directory" | "symlink";
};


function joinPath(base: string, name: string): string {
  if (base === "/") {
    return `/${name}`;
  }
  return `${base}/${name}`;
}

function parentPath(path: string): string {
  if (path === "/") {
    return "/";
  }
  const index = path.lastIndexOf("/");
  return index <= 0 ? "/" : path.slice(0, index);
}

function baseName(path: string): string {
  if (path === "/") {
    return "/";
  }
  return path.slice(path.lastIndexOf("/") + 1);
}

function normalizeAbsolute(input: string, cwd: string): string {
  const source = input.startsWith("/") ? input : `${cwd}/${input}`;
  const output: string[] = [];
  for (const part of source.split("/")) {
    if (part === "" || part === ".") {
      continue;
    }
    if (part === "..") {
      output.pop();
    } else {
      output.push(part);
    }
  }
  return `/${output.join("/")}`;
}

export class VirtualFileSystem {
  private root: VfsInode;
  private nextIno: number;

  constructor(mtime: number) {
    this.nextIno = 2;
    this.root = {
      ino: 1,
      type: "directory",
      mode: 0o755,
      owner: "root",
      group: "root",
      mtime,
      links: 2,
      content: "",
      entries: new Map(),
      target: "",
    };
  }

  makeNode(options: MakeNodeOptions): VfsInode {
    const inode: VfsInode = {
      ino: this.nextIno,
      type: options.type,
      mode: options.mode,
      owner: options.owner ?? "root",
      group: options.group ?? options.owner ?? "root",
      mtime: options.mtime,
      links: 1,
      content: options.content ?? "",
      entries: options.type === "directory" ? new Map() : null,
      target: options.target ?? "",
    };
    this.nextIno += 1;
    if (inode.type === "directory") {
      inode.links = 2;
    }
    return inode;
  }

  private permissionBits(inode: VfsInode, user: VfsUser): number {
    if (inode.owner === user.name) {
      return (inode.mode >> 6) & 7;
    }
    if (user.groups.includes(inode.group)) {
      return (inode.mode >> 3) & 7;
    }
    return inode.mode & 7;
  }

  can(inode: VfsInode, user: VfsUser, permission: "r" | "w" | "x"): boolean {
    if (user.uid === 0) {
      return true;
    }
    const mask = permission === "r" ? 4 : permission === "w" ? 2 : 1;
    return (this.permissionBits(inode, user) & mask) !== 0;
  }

  private assert(inode: VfsInode, user: VfsUser, permission: "r" | "w" | "x", path: string, operation = ""): void {
    if (!this.can(inode, user, permission)) {
      const prefix = operation ? `${operation}: ` : "";
      throw new VfsError("EACCES", `${prefix}Permission denied`, path);
    }
  }

  private joinInput(input: string, cwd: string): string {
    if (input === "") {
      return cwd;
    }
    return input.startsWith("/") ? input : `${cwd === "/" ? "" : cwd}/${input}`;
  }

  resolve(input: string, cwd: string, user: VfsUser = ROOT, followFinal = true): ResolvedPath {
    const initial = this.joinInput(input, cwd);
    return this.resolveAbsolute(initial, user, followFinal, 0);
  }

  private resolveAbsolute(input: string, user: VfsUser, followFinal: boolean, depth: number): ResolvedPath {
    if (depth > 40) {
      throw new VfsError("ELOOP", "Too many levels of symbolic links", input);
    }

    let inode = this.root;
    let currentPath = "/";
    this.assert(inode, user, "x", "/");

    const parts = input.split("/").filter((part) => part.length > 0);
    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index];
      if (part === ".") {
        continue;
      }
      if (part === "..") {
        currentPath = parentPath(currentPath);
        inode = currentPath === "/" ? this.root : this.resolveAbsolute(currentPath, user, true, depth).inode;
        continue;
      }
      if (inode.type !== "directory" || inode.entries == null) {
        throw new VfsError("ENOTDIR", "Not a directory", currentPath);
      }
      this.assert(inode, user, "x", currentPath);
      const child = inode.entries.get(part);
      if (!child) {
        throw new VfsError("ENOENT", "No such file or directory", joinPath(currentPath, part));
      }
      const childPath = joinPath(currentPath, part);
      const final = index === parts.length - 1;
      if (child.type === "symlink" && (!final || followFinal)) {
        if (depth + 1 > 40) {
          throw new VfsError("ELOOP", "Too many levels of symbolic links", childPath);
        }
        const target = child.target.startsWith("/") ? child.target : `${currentPath}/${child.target}`;
        const resolved = this.resolveAbsolute(target, user, true, depth + 1);
        inode = resolved.inode;
        currentPath = resolved.path;
      } else {
        inode = child;
        currentPath = childPath;
      }
    }

    return { inode, path: currentPath };
  }

  parentOf(input: string, cwd: string, user: VfsUser): { parent: VfsInode; parentPath: string; name: string; logicalPath: string } {
    const fullInput = this.joinInput(input, cwd);
    const trimmed = fullInput.replace(/\/+$/, "") || "/";
    if (trimmed === "/") {
      return { parent: this.root, parentPath: "/", name: "", logicalPath: "/" };
    }
    const slash = trimmed.lastIndexOf("/");
    const parentInput = slash <= 0 ? "/" : trimmed.slice(0, slash);
    const name = trimmed.slice(slash + 1);
    const resolvedParent = this.resolveAbsolute(parentInput, user, true, 0);
    if (resolvedParent.inode.type !== "directory") {
      throw new VfsError("ENOTDIR", "Not a directory", parentInput);
    }
    return { parent: resolvedParent.inode, parentPath: resolvedParent.path, name, logicalPath: normalizeAbsolute(trimmed, "/") };
  }

  stat(input: string, cwd: string, user: VfsUser = ROOT, followFinal = true): VfsStat {
    const resolved = this.resolve(input, cwd, user, followFinal);
    return this.statInode(resolved.inode);
  }

  statInode(inode: VfsInode): VfsStat {
    return {
      type: inode.type,
      mode: inode.mode,
      owner: inode.owner,
      group: inode.group,
      size: inode.type === "directory" ? 4096 : inode.type === "symlink" ? byteLength(inode.target) : byteLength(inode.content),
      mtime: inode.mtime,
      inode: inode.ino,
      links: inode.links,
    };
  }

  private writableParent(parent: VfsInode, user: VfsUser, path: string): void {
    this.assert(parent, user, "w", path);
    this.assert(parent, user, "x", path);
  }

  createFile(input: string, cwd: string, user: VfsUser, content: string, mode: number, mtime: number): VfsInode {
    const details = this.parentOf(input, cwd, user);
    this.writableParent(details.parent, user, details.parentPath);
    if (details.name === "" || details.name === "." || details.name === "..") {
      throw new VfsError("EISDIR", "Is a directory", input);
    }
    const existing = details.parent.entries?.get(details.name);
    if (existing) {
      if (existing.type === "directory") {
        throw new VfsError("EISDIR", "Is a directory", input);
      }
      throw new VfsError("EEXIST", "File exists", input);
    }
    const node = this.makeNode({ type: "file", mode, owner: user.name, group: user.groups[0], mtime, content });
    details.parent.entries?.set(details.name, node);
    details.parent.mtime = mtime;
    return node;
  }

  mkdir(input: string, cwd: string, user: VfsUser, mode: number, mtime: number): VfsInode {
    const details = this.parentOf(input, cwd, user);
    this.writableParent(details.parent, user, details.parentPath);
    if (details.name === "" || details.name === "." || details.name === ".." || details.parent.entries?.has(details.name)) {
      throw new VfsError("EEXIST", "File exists", input);
    }
    const node = this.makeNode({ type: "directory", mode, owner: user.name, group: user.groups[0], mtime });
    details.parent.entries?.set(details.name, node);
    details.parent.links += 1;
    details.parent.mtime = mtime;
    return node;
  }

  private unlinkNode(parent: VfsInode, name: string, user: VfsUser, path: string, mtime: number): VfsInode {
    if (parent.entries == null) {
      throw new VfsError("ENOTDIR", "Not a directory", path);
    }
    const node = parent.entries.get(name);
    if (!node) {
      throw new VfsError("ENOENT", "No such file or directory", path);
    }
    this.writableParent(parent, user, path);
    if ((parent.mode & 0o1000) !== 0 && user.uid !== 0 && parent.owner !== user.name && node.owner !== user.name) {
      throw new VfsError("EPERM", "Operation not permitted", path);
    }
    parent.entries.delete(name);
    node.links -= 1;
    if (node.type === "directory") {
      parent.links -= 1;
    }
    parent.mtime = mtime;
    return node;
  }

  remove(input: string, cwd: string, user: VfsUser, mtime: number, recursive: boolean): void {
    const details = this.parentOf(input, cwd, user);
    const node = details.parent.entries?.get(details.name);
    if (!node) {
      throw new VfsError("ENOENT", "No such file or directory", input);
    }
    if (details.logicalPath === "/") {
      throw new VfsError("EPERM", "cannot remove root", input);
    }
    if (node.type === "directory") {
      if (!recursive) {
        throw new VfsError("EISDIR", "Is a directory", input);
      }
      this.removeDirectoryRecursive(node, user, mtime);
    }
    this.unlinkNode(details.parent, details.name, user, input, mtime);
  }

  private removeDirectoryRecursive(inode: VfsInode, user: VfsUser, mtime: number): void {
    if (inode.entries == null) {
      return;
    }
    for (const [name, child] of Array.from(inode.entries)) {
      if (child.type === "directory") {
        this.removeDirectoryRecursive(child, user, mtime);
      }
      this.unlinkNode(inode, name, user, name, mtime);
    }
  }

  rmdir(input: string, cwd: string, user: VfsUser, mtime: number): void {
    const details = this.parentOf(input, cwd, user);
    const node = details.parent.entries?.get(details.name);
    if (!node) {
      throw new VfsError("ENOENT", "No such file or directory", input);
    }
    if (node.type !== "directory") {
      throw new VfsError("ENOTDIR", "Not a directory", input);
    }
    if ((node.entries?.size ?? 0) > 0) {
      throw new VfsError("ENOTEMPTY", "Directory not empty", input);
    }
    this.unlinkNode(details.parent, details.name, user, input, mtime);
  }

  private isDevNull(resolved: ResolvedPath): boolean {
    return resolved.path === "/dev/null";
  }

  readFile(input: string, cwd: string, user: VfsUser): string {
    const resolved = this.resolve(input, cwd, user, true);
    if (resolved.inode.type === "directory") {
      throw new VfsError("EISDIR", "Is a directory", input);
    }
    this.assert(resolved.inode, user, "r", input);
    if (this.isDevNull(resolved)) {
      return "";
    }
    return resolved.inode.content;
  }

  writeFile(input: string, cwd: string, user: VfsUser, content: string, append: boolean, mtime: number): VfsInode {
    const inode = this.openForWrite(input, cwd, user, append, mtime);
    if (inode === null) {
      return this.makeNode({ type: "file", mode: 0o666, mtime });
    }
    inode.content = append ? inode.content + content : content;
    inode.mtime = mtime;
    return inode;
  }

  openForWrite(input: string, cwd: string, user: VfsUser, append: boolean, mtime: number): VfsInode | null {
    let resolved: ResolvedPath;
    try {
      resolved = this.resolve(input, cwd, user, true);
    } catch (error) {
      if (error instanceof VfsError && error.code === "ENOENT") {
        const node = this.createFile(input, cwd, user, "", 0o644, mtime);
        return node;
      }
      throw error;
    }
    if (resolved.inode.type === "directory") {
      throw new VfsError("EISDIR", "Is a directory", input);
    }
    if (resolved.inode.type === "symlink") {
      throw new VfsError("EINVAL", "Invalid argument", input);
    }
    this.assert(resolved.inode, user, "w", input);
    if (this.isDevNull(resolved)) {
      return null;
    }
    if (!append) {
      resolved.inode.content = "";
    }
    resolved.inode.mtime = mtime;
    return resolved.inode;
  }

  list(input: string, cwd: string, user: VfsUser): Array<[string, VfsInode]> {
    const resolved = this.resolve(input, cwd, user, true);
    if (resolved.inode.type !== "directory" || resolved.inode.entries == null) {
      throw new VfsError("ENOTDIR", "Not a directory", input);
    }
    this.assert(resolved.inode, user, "r", input);
    return Array.from(resolved.inode.entries.entries());
  }

  link(sourceInput: string, targetInput: string, cwd: string, user: VfsUser, mtime: number): void {
    const source = this.resolve(sourceInput, cwd, user, true);
    if (source.inode.type === "directory") {
      throw new VfsError("EPERM", "hard link not allowed for directory", sourceInput);
    }
    const details = this.parentOf(targetInput, cwd, user);
    this.writableParent(details.parent, user, details.parentPath);
    if (details.name === "." || details.name === ".." || details.name === "") {
      throw new VfsError("EEXIST", "File exists", targetInput);
    }
    if (details.parent.entries?.has(details.name)) {
      throw new VfsError("EEXIST", "File exists", targetInput);
    }
    details.parent.entries?.set(details.name, source.inode);
    source.inode.links += 1;
    details.parent.mtime = mtime;
  }

  symlink(target: string, linkInput: string, cwd: string, user: VfsUser, mtime: number, force: boolean): void {
    const details = this.parentOf(linkInput, cwd, user);
    this.writableParent(details.parent, user, details.parentPath);
    if (details.name === "." || details.name === ".." || details.name === "") {
      throw new VfsError("EEXIST", "File exists", linkInput);
    }
    if (details.parent.entries?.has(details.name)) {
      if (!force) {
        throw new VfsError("EEXIST", "File exists", linkInput);
      }
      this.unlinkNode(details.parent, details.name, user, linkInput, mtime);
    }
    const node = this.makeNode({ type: "symlink", mode: 0o777, owner: user.name, group: user.groups[0], mtime, target });
    details.parent.entries?.set(details.name, node);
    details.parent.mtime = mtime;
  }

  rename(sourceInput: string, targetInput: string, cwd: string, user: VfsUser, mtime: number): void {
    const sourceDetails = this.parentOf(sourceInput, cwd, user);
    const node = sourceDetails.parent.entries?.get(sourceDetails.name);
    if (!node) {
      throw new VfsError("ENOENT", "No such file or directory", sourceInput);
    }
    const targetDetails = this.parentOf(targetInput, cwd, user);
    if (targetDetails.name === "." || targetDetails.name === ".." || targetDetails.name === "") {
      throw new VfsError("EBUSY", "Device or resource busy", targetInput);
    }
    this.writableParent(sourceDetails.parent, user, sourceDetails.parentPath);
    this.writableParent(targetDetails.parent, user, targetDetails.parentPath);
    const existing = targetDetails.parent.entries?.get(targetDetails.name);
    if (existing === node) {
      throw new VfsError("EINVAL", "are the same file", targetInput);
    }
    if (node.type === "directory") {
      const sourceAbsolute = normalizeAbsolute(this.joinInput(sourceInput, cwd), "/");
      const targetAbsolute = normalizeAbsolute(this.joinInput(targetInput, cwd), "/");
      if (targetAbsolute === sourceAbsolute || targetAbsolute.startsWith(`${sourceAbsolute}/`)) {
        throw new VfsError("EINVAL", "cannot move a directory into itself", targetInput);
      }
    }
    if (existing) {
      if (existing.type === "directory" && (existing.entries?.size ?? 0) > 0) {
        throw new VfsError("ENOTEMPTY", "Directory not empty", targetInput);
      }
      if (node.type === "directory" && existing.type !== "directory") {
        throw new VfsError("ENOTDIR", "Not a directory", targetInput);
      }
      if (node.type !== "directory" && existing.type === "directory") {
        throw new VfsError("EISDIR", "Is a directory", targetInput);
      }
      this.unlinkNode(targetDetails.parent, targetDetails.name, user, targetInput, mtime);
    }
    sourceDetails.parent.entries?.delete(sourceDetails.name);
    targetDetails.parent.entries?.set(targetDetails.name, node);
    if (node.type === "directory") {
      sourceDetails.parent.links -= 1;
      targetDetails.parent.links += 1;
    }
    sourceDetails.parent.mtime = mtime;
    targetDetails.parent.mtime = mtime;
  }

  copyNode(source: VfsInode, mtime: number): VfsInode {
    const copy = this.makeNode({
      type: source.type,
      mode: source.mode,
      owner: source.owner,
      group: source.group,
      mtime,
      content: source.content,
      target: source.target,
    });
    if (source.entries) {
      copy.entries = new Map();
      for (const [name, child] of source.entries) {
        copy.entries.set(name, this.copyNode(child, mtime));
      }
    }
    return copy;
  }

  copy(sourceInput: string, targetInput: string, cwd: string, user: VfsUser, mtime: number, recursive: boolean): void {
    const source = this.resolve(sourceInput, cwd, user, true);
    if (source.inode.type === "directory" && !recursive) {
      throw new VfsError("EISDIR", "omitting directory", sourceInput);
    }
    if (!this.can(source.inode, user, "r")) {
      throw new VfsError("EACCES", "Permission denied", sourceInput);
    }

    let destinationInput = targetInput;
    try {
      const destination = this.resolve(targetInput, cwd, user, true);
      if (destination.inode.type === "directory") {
        destinationInput = `${targetInput.replace(/\/+$/, "")}/${baseName(sourceInput.replace(/\/+$/, ""))}`;
      }
    } catch (error) {
      if (!(error instanceof VfsError && error.code === "ENOENT")) {
        throw error;
      }
    }

    const sourcePhysical = normalizeAbsolute(this.joinInput(sourceInput, cwd), "/");
    const targetPhysicalInput = normalizeAbsolute(this.joinInput(destinationInput, cwd), "/");
    if (source.inode.type === "directory" && (targetPhysicalInput === sourcePhysical || targetPhysicalInput.startsWith(`${sourcePhysical}/`))) {
      throw new VfsError("EINVAL", "cannot copy a directory into itself", sourceInput);
    }

    this.copyRecursive(source.inode, sourceInput, destinationInput, cwd, user, mtime);
  }

  private copyRecursive(sourceInode: VfsInode, sourceInput: string, destinationInput: string, cwd: string, user: VfsUser, mtime: number): void {
    let existingInode: VfsInode | null = null;
    try {
      existingInode = this.resolve(destinationInput, cwd, user, true).inode;
    } catch (error) {
      if (!(error instanceof VfsError && error.code === "ENOENT")) {
        throw error;
      }
    }

    if (existingInode !== null) {
      if (existingInode === sourceInode) {
        throw new VfsError("EINVAL", "are the same file", destinationInput);
      }
      if (sourceInode.type === "directory" && existingInode.type !== "directory") {
        throw new VfsError("EEXIST", "cannot overwrite non-directory with directory", destinationInput);
      }
      if (sourceInode.type !== "directory" && existingInode.type === "directory") {
        throw new VfsError("EISDIR", "Is a directory", destinationInput);
      }
      if (sourceInode.type === "directory" && existingInode.type === "directory") {
        for (const [name, child] of Array.from(sourceInode.entries ?? [])) {
          this.copyRecursive(child, `${sourceInput}/${name}`, `${destinationInput}/${name}`, cwd, user, mtime);
        }
        return;
      }
      if (sourceInode.type === "symlink") {
        const details = this.parentOf(destinationInput, cwd, user);
        this.writableParent(details.parent, user, details.parentPath);
        this.unlinkNode(details.parent, details.name, user, destinationInput, mtime);
      } else {
        if (!this.can(existingInode, user, "w")) {
          throw new VfsError("EACCES", "Permission denied", destinationInput);
        }
        if (normalizeAbsolute(this.joinInput(destinationInput, cwd), "/") !== "/dev/null") {
          existingInode.content = sourceInode.content;
          existingInode.mtime = mtime;
        }
        return;
      }
    }

    const details = this.parentOf(destinationInput, cwd, user);
    this.writableParent(details.parent, user, details.parentPath);
    if (details.name === "." || details.name === ".." || details.name === "") {
      throw new VfsError("EEXIST", "File exists", destinationInput);
    }
    const copy = this.copyNode(sourceInode, mtime);
    const ownTree = (inode: VfsInode) => {
      inode.owner = user.name;
      inode.group = user.groups[0];
      if (inode.entries) for (const child of inode.entries.values()) ownTree(child);
    };
    ownTree(copy);
    details.parent.entries?.set(details.name, copy);
    if (copy.type === "directory") {
      details.parent.links += 1;
    }
    details.parent.mtime = mtime;
  }

  reader(cwd: string, variables: Readonly<Record<string, string>>): VfsReader {
    const expandHome = (path: string): string => {
      if (path === "~") {
        return variables.HOME ?? "/";
      }
      if (path.startsWith("~/")) {
        return `${variables.HOME ?? "/"}${path.slice(1)}`;
      }
      return path;
    };
    const wrap = <T>(operation: () => T, fallback: T): T => {
      try {
        return operation();
      } catch {
        return fallback;
      }
    };
    return {
      exists: (path) => wrap(() => {
        this.resolve(expandHome(path), cwd, ROOT, true);
        return true;
      }, false),
      readFile: (path) => wrap(() => {
        const resolved = this.resolve(expandHome(path), cwd, ROOT, true);
        return resolved.inode.type === "file" ? resolved.inode.content : null;
      }, null),
      stat: (path) => wrap(() => this.stat(expandHome(path), cwd, ROOT, true), null),
      listDir: (path) => wrap(() => {
        const resolved = this.resolve(expandHome(path), cwd, ROOT, true);
        return resolved.inode.type === "directory" && resolved.inode.entries ? Array.from(resolved.inode.entries.keys()) : null;
      }, null),
      isSymlink: (path) => wrap(() => this.resolve(expandHome(path), cwd, ROOT, false).inode.type === "symlink", false),
      readLink: (path) => wrap(() => {
        const resolved = this.resolve(expandHome(path), cwd, ROOT, false);
        return resolved.inode.type === "symlink" ? resolved.inode.target : null;
      }, null),
    };
  }
}

export function formatMode(mode: number, type: string): string {
  const typeChar = type === "directory" ? "d" : type === "symlink" ? "l" : "-";
  let output = typeChar;
  for (const shift of [6, 3, 0]) {
    const bits = (mode >> shift) & 7;
    output += (bits & 4) !== 0 ? "r" : "-";
    output += (bits & 2) !== 0 ? "w" : "-";
    output += (bits & 1) !== 0 ? "x" : "-";
  }
  const chars = output.split("");
  if ((mode & 0o4000) !== 0) chars[3] = chars[3] === "x" ? "s" : "S";
  if ((mode & 0o2000) !== 0) chars[6] = chars[6] === "x" ? "s" : "S";
  if ((mode & 0o1000) !== 0) chars[9] = chars[9] === "x" ? "t" : "T";
  return chars.join("");
}

export function displayPath(path: string): string {
  return path === "" ? "/" : path;
}
