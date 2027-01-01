import { ROOT, STUDENT, VirtualFileSystem } from "@/lib/vfs/filesystem";

export const BASE_MTIME = 1706745600000;

const passwd = `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
bin:x:2:2:bin:/bin:/usr/sbin/nologin
sys:x:3:3:sys:/dev:/usr/sbin/nologin
sync:x:4:65534:sync:/bin:/bin/sync
games:x:5:60:games:/usr/games:/usr/sbin/nologin
man:x:6:12:man:/var/cache/man:/usr/sbin/nologin
lp:x:7:7:lp:/var/spool/lpd:/usr/sbin/nologin
mail:x:8:8:mail:/var/mail:/usr/sbin/nologin
news:x:9:9:news:/var/spool/news:/usr/sbin/nologin
student:x:1000:1000:Kerno Student:/home/student:/bin/bash
`;

const group = `root:x:0:
daemon:x:1:
bin:x:2:
sys:x:3:
adm:x:4:
tty:x:5:
disk:x:6:
lp:x:7:
mail:x:8:
news:x:9:
sudo:x:27:student
student:x:1000:
`;

const hosts = `127.0.0.1 localhost
::1 localhost ip6-localhost ip6-loopback
ff02::1 ip6-allnodes
ff02::2 ip6-allrouters
`;

const fstab = `# /etc/fstab: static file system information.
UUID=kerno-root / ext4 errors=remount-ro 0 1
tmpfs /tmp tmpfs defaults,nosuid,nodev 0 0
`;

const osRelease = `PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"
NAME="Debian GNU/Linux"
VERSION_ID="12"
VERSION="12 (bookworm)"
VERSION_CODENAME=bookworm
ID=debian
`;

const cpuinfo = `processor : 0
vendor_id : GenuineIntel
model name : Kerno Virtual CPU
cpu MHz : 2592.000
cache size : 32768 KB
`;

const meminfo = `MemTotal:        2048000 kB
MemFree:         1024000 kB
MemAvailable:    1536000 kB
Buffers:           81920 kB
Cached:           409600 kB
`;

function ensureDir(fs: VirtualFileSystem, path: string, mode = 0o755, owner = "root", group = "root"): void {
  const parts = path.split("/").filter(Boolean);
  let current = "/";
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    const next = current === "/" ? `/${part}` : `${current}/${part}`;
    const last = index === parts.length - 1;
    try {
      fs.resolve(next, "/", ROOT, false);
    } catch {
      const node = fs.mkdir(next, "/", ROOT, mode, BASE_MTIME);
      if (last) {
        node.owner = owner;
        node.group = group;
        node.mode = mode;
      }
    }
    current = next;
  }
}

function putFile(fs: VirtualFileSystem, path: string, content: string, mode = 0o644, owner = "root", group = "root"): void {
  const parent = path.slice(0, path.lastIndexOf("/")) || "/";
  ensureDir(fs, parent);
  const node = fs.createFile(path, "/", ROOT, content, mode, BASE_MTIME);
  node.owner = owner;
  node.group = group;
  node.mode = mode;
}

export function createBaseFileSystem(externalCommands: readonly string[]): VirtualFileSystem {
  const fs = new VirtualFileSystem(BASE_MTIME);
  ensureDir(fs, "/home/student", 0o755, "student", "student");
  ensureDir(fs, "/root", 0o700);
  ensureDir(fs, "/etc");
  ensureDir(fs, "/var/log");
  ensureDir(fs, "/proc");
  ensureDir(fs, "/dev");
  ensureDir(fs, "/tmp", 0o1777);
  ensureDir(fs, "/usr/bin");
  ensureDir(fs, "/usr/local/bin");
  ensureDir(fs, "/usr/share/man");
  fs.symlink("usr/bin", "/bin", "/", ROOT, BASE_MTIME, false);

  putFile(fs, "/home/student/.bashrc", "# ~/.bashrc: interactive shell configuration\nalias ll='ls -l'\n", 0o644, "student", "student");
  putFile(fs, "/home/student/.profile", "# ~/.profile: login shell configuration\nexport EDITOR=nano\n", 0o644, "student", "student");
  putFile(fs, "/etc/passwd", passwd);
  putFile(fs, "/etc/group", group);
  putFile(fs, "/etc/hosts", hosts);
  putFile(fs, "/etc/hostname", "kerno\n");
  putFile(fs, "/etc/fstab", fstab);
  putFile(fs, "/etc/os-release", osRelease);
  putFile(fs, "/etc/shells", "/bin/sh\n/bin/bash\n/usr/bin/bash\n");
  putFile(fs, "/etc/profile", "# system-wide profile\nexport PATH=/usr/local/bin:/usr/bin:/bin\n");
  putFile(fs, "/var/log/syslog", "2024-02-01T00:00:00.000Z kerno kernel: simulated system ready\n");
  putFile(fs, "/proc/cpuinfo", cpuinfo);
  putFile(fs, "/proc/meminfo", meminfo);
  putFile(fs, "/dev/null", "", 0o666);
  putFile(fs, "/proc/version", "Linux version 6.1.0-18-amd64 (debian-kernel@lists.debian.org) #1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)\n");

  const builtinDuplicates = ["echo", "pwd", "true", "false", "kill"];
  for (const name of new Set([...externalCommands, ...builtinDuplicates])) {
    putFile(fs, `/usr/bin/${name}`, "", 0o755);
  }
  const studentHome = fs.resolve("/home/student", "/", ROOT).inode;
  studentHome.owner = STUDENT.name;
  studentHome.group = "student";
  return fs;
}
