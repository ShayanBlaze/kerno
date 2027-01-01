import assert from "node:assert/strict";
import test from "node:test";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";

const environment = {
  HOME: "/home/student",
  USER: "student",
  SHELL: "/bin/bash",
  PATH: "/usr/local/bin:/usr/bin:/bin",
  PWD: "/home/student",
  LANG: "en_US.UTF-8",
};

function shell() {
  return createSimulatedShell({ cwd: "/home/student", environment });
}

test("globbing matches files with correct regex escaping", () => {
  const sh = shell();
  assert.equal(sh.execute("mkdir docs downloads && touch a.txt b.txt").exitCode, 0);
  assert.equal(sh.execute("echo d*").output, "docs downloads\n");
  assert.equal(sh.execute("echo *.txt").output, "a.txt b.txt\n");
  assert.equal(sh.execute("echo /etc/host*").output, "/etc/hostname /etc/hosts\n");
  assert.equal(sh.execute("echo /etc/host?").output, "/etc/hosts\n");
  assert.equal(sh.execute("echo /e*/host*").output, "/etc/hostname /etc/hosts\n");
  assert.equal(sh.execute('echo "d*"').output, "d*\n");
  assert.equal(sh.execute("echo zzz*").output, "zzz*\n");
});

test("glob keeps typed ./ and ../ prefixes and trailing slash", () => {
  const sh = shell();
  assert.equal(sh.execute("mkdir docs").exitCode, 0);
  assert.equal(sh.execute("echo ./d*").output, "./docs\n");
  assert.equal(sh.execute("echo ../*").output, "../student\n");
  assert.equal(sh.execute("echo */").output, "docs/\n");
  assert.equal(sh.execute("ls -d */").output, "docs/\n");
});

test("find -name handles regex special characters literally", () => {
  const sh = shell();
  assert.equal(sh.execute("touch 'a[b' 'xay' && mkdir -p sub").exitCode, 0);
  assert.equal(sh.execute("find . -name 'a[b'").output, "./a[b\n");
  const result = sh.execute("find . -name 'x?y'");
  assert.equal(result.output, "./xay\n");
});

test("grep BRE metacharacters are literal unless backslashed", () => {
  const sh = shell();
  sh.execute("printf x 2>/dev/null; true");
  assert.equal(sh.execute("echo 'aaa' > t && echo 'a+b' >> t && echo 'a.b' >> t && echo 'axb' >> t && echo 'aaab' >> t").exitCode, 0);
  assert.equal(sh.execute("grep 'a+' t").output, "a+b\n");
  assert.equal(sh.execute("grep 'a\\.b' t").output, "a.b\n");
  assert.equal(sh.execute("grep 'a\\+b' t").output, "aaab\n");
  assert.equal(sh.execute("grep -E 'a+b' t").output, "aaab\n");
});

test("grep posix classes work anywhere inside brackets", () => {
  const sh = shell();
  sh.execute("echo 'abc' > t && echo 'a1c' >> t && echo 'a_c' >> t");
  assert.equal(sh.execute("grep 'a[^[:digit:]]c' t").output, "abc\na_c\n");
  assert.equal(sh.execute("grep 'a[[:alpha:]_]c' t").output, "abc\na_c\n");
  assert.equal(sh.execute("grep 'a[[:digit:]]c' t").output, "a1c\n");
});

test("grep word anchors and -v exit status and -c per file", () => {
  const sh = shell();
  sh.execute("echo 'cat cats' > t");
  assert.equal(sh.execute("grep '\\<cat\\>' t").output, "cat cats\n");
  const inverted = sh.execute("grep -v cat t");
  assert.equal(inverted.exitCode, 1);
  const invertedMatch = sh.execute("grep -v dog t");
  assert.equal(invertedMatch.exitCode, 0);
  sh.execute("echo 'x' > f1 && echo 'x' > f2 && echo 'x' >> f2");
  assert.equal(sh.execute("grep -c x f1 f2").output, "f1:1\nf2:2\n");
});

test("echo -e unknown escapes print backslash and character", () => {
  const sh = shell();
  assert.equal(sh.execute("echo -e 'a\\qb'").output, "a\\qb\n");
  assert.equal(sh.execute("echo -e 'a\\nb'").output, "a\nb\n");
});

test("head and tail treat trailing newline correctly", () => {
  const sh = shell();
  sh.execute("printf x 2>/dev/null; echo a > f && echo b >> f");
  assert.equal(sh.execute("cat f").output, "a\nb\n");
  assert.equal(sh.execute("tail -n 1 f").output, "b\n");
  assert.equal(sh.execute("head -n 5 f").output, "a\nb\n");
  assert.equal(sh.execute("head -n 1 f").output, "a\n");
  assert.equal(sh.execute("tail -n +2 f").output, "b\n");
  assert.equal(sh.execute("echo 'x' | head -n 3").output, "x\n");
});

test("cat -n numbers lines continuously without phantom line", () => {
  const sh = shell();
  sh.execute("echo a > f && echo b >> f");
  assert.equal(sh.execute("cat -n f").output, "     1\ta\n     2\tb\n");
});

test("cut prints delimiter-less lines whole and keeps empty lines", () => {
  const sh = shell();
  sh.execute("echo 'a:b:c' > f && echo 'nodelim' >> f && echo 'x:y' >> f");
  assert.equal(sh.execute("cut -d: -f2 f").output, "b\nnodelim\ny\n");
});

test("wc single count single input has no padding and -c counts utf-8 bytes", () => {
  const sh = shell();
  const result = sh.execute("echo hello | wc -l");
  assert.equal(result.output, "1\n");
  sh.execute("echo 'é' > f");
  assert.equal(sh.execute("wc -c < f").output, "3\n");
  assert.equal(sh.getState().vfs.stat("f")?.size, 3);
});

test("/dev/null discards writes and reads empty", () => {
  const sh = shell();
  assert.equal(sh.execute("echo hi > /dev/null").exitCode, 0);
  assert.equal(sh.execute("cat /dev/null").output, "");
  assert.equal(sh.execute("echo hi | tee /dev/null").output, "hi\n");
  assert.equal(sh.execute("cat /dev/null").output, "");
  assert.equal(sh.execute("echo x > f && cp f /dev/null && cat /dev/null").output, "");
});

test("mv refuses moving a directory into itself and same-file is a no-op error", () => {
  const sh = shell();
  sh.execute("mkdir a && echo x > a/file");
  const moved = sh.execute("mv a a/b");
  assert.equal(moved.exitCode, 1);
  assert.equal(sh.execute("test x 2>/dev/null; ls a").output, "file\n");
  assert.equal(sh.execute("echo x > f").exitCode, 0);
  const same = sh.execute("mv f f");
  assert.equal(same.exitCode, 1);
  assert.match(same.output, /are the same file/);
  assert.equal(sh.execute("cat f").output, "x\n");
  assert.equal(sh.getState().vfs.stat("f")?.links, 1);
});

test("cp same file error, writes into existing inode preserving hard links", () => {
  const sh = shell();
  sh.execute("echo x > a && ln a hard");
  const same = sh.execute("cp a a");
  assert.equal(same.exitCode, 1);
  assert.match(same.output, /are the same file/);
  sh.execute("echo new > src");
  assert.equal(sh.execute("cp src a").exitCode, 0);
  assert.equal(sh.execute("cat hard").output, "new\n");
  assert.equal(sh.getState().vfs.stat("a")?.inode, sh.getState().vfs.stat("hard")?.inode);
});

test("cp follows symlink source, merges into existing dir, needs dir target for multiple", () => {
  const sh = shell();
  sh.execute("echo x > real && ln -s real linkv");
  assert.equal(sh.execute("cp linkv copied && cat copied").output, "x\n");
  sh.execute("mkdir -p src/inner && echo y > src/inner/f && mkdir -p dest/src && echo keep > dest/src/other");
  assert.equal(sh.execute("cp -r src dest").exitCode, 0);
  assert.equal(sh.execute("cat dest/src/other").output, "keep\n");
  assert.equal(sh.execute("cat dest/src/inner/f").output, "y\n");
  sh.execute("touch m1 m2 && echo x > notdir");
  const multi = sh.execute("cp m1 m2 notdir");
  assert.equal(multi.exitCode, 1);
});

test("ln with one operand or directory target creates inside", () => {
  const sh = shell();
  sh.execute("echo x > target && echo y > other && mkdir dir");
  assert.equal(sh.execute("ln target dir").exitCode, 0);
  assert.equal(sh.getState().vfs.exists("dir/target"), true);
  assert.equal(sh.execute("cd dir && ln ../other").exitCode, 0);
  assert.equal(sh.getState().vfs.exists("/home/student/dir/other"), true);
  assert.equal(sh.getState().vfs.stat("other")?.links, 2);
});

test("mkdir and link creation reject dot names, rm refuses . and ..", () => {
  const sh = shell();
  assert.equal(sh.execute("mkdir .").exitCode, 1);
  assert.equal(sh.execute("mkdir ..").exitCode, 1);
  assert.equal(sh.execute("echo x > f && ln f .").exitCode, 1);
  assert.equal(sh.execute("ln -s f ..").exitCode, 1);
  const rmDot = sh.execute("rm -r .");
  assert.equal(rmDot.exitCode, 1);
  assert.match(rmDot.output, /refusing to remove/);
  const rmDotDot = sh.execute("rm -r ..");
  assert.equal(rmDotDot.exitCode, 1);
  assert.equal(sh.execute("ls /home").output, "student\n");
});

test("chmod accepts symbolic modes starting with dash", () => {
  const sh = shell();
  sh.execute("echo x > f && chmod 777 f");
  assert.equal(sh.execute("chmod -x f").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("f")?.mode, 0o666);
  assert.equal(sh.execute("chmod -w f").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("f")?.mode, 0o444);
  sh.execute("mkdir d && touch d/inner && chmod 777 -R d 2>/dev/null; chmod -R -x d");
  assert.equal((sh.getState().vfs.stat("d/inner")?.mode ?? 0) & 0o111, 0);
});

test("chmod and chown follow symlink operands but -R skips symlinks", () => {
  const sh = shell();
  sh.execute("echo x > real && ln -s real linkv");
  assert.equal(sh.execute("chmod 600 linkv").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("real")?.mode, 0o600);
  sh.execute("mkdir tree && touch tree/inner && ln -s inner tree/slink && chmod 777 tree/inner");
  assert.equal(sh.execute("chmod -R 755 tree").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("tree/inner")?.mode, 0o755);
  assert.equal(sh.execute("sudo chown root linkv").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("real")?.owner, "root");
});

test("chown validates users and groups against etc files", () => {
  const sh = shell();
  sh.execute("echo x > f");
  const badUser = sh.execute("sudo chown nosuchuser f");
  assert.equal(badUser.exitCode, 1);
  assert.match(badUser.output, /invalid user/);
  const badGroup = sh.execute("sudo chown :nosuchgroup f");
  assert.equal(badGroup.exitCode, 1);
  assert.match(badGroup.output, /invalid group/);
  assert.equal(sh.execute("sudo chown daemon f").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("f")?.owner, "daemon");
});

test("completion after a command word completes paths not commands", () => {
  const sh = shell();
  sh.execute("mkdir docs");
  const afterSpace = sh.complete("cat ", 4);
  assert.equal(afterSpace.candidates.includes("cat"), false);
  const docCompletion = sh.complete("cat do", 6);
  assert.equal(docCompletion.line, "cat docs/");
  const sudoCompletion = sh.complete("sudo una", 8);
  assert.equal(sudoCompletion.line, "sudo uname ");
  const piped = sh.complete("ls | una", 8);
  assert.equal(piped.line, "ls | uname ");
  const redirectTarget = sh.complete("cat > do", 8);
  assert.equal(redirectTarget.line, "cat > docs/");
});

test("constructing with a throwing now works including initialFiles", () => {
  const throwing = () => {
    throw new Error("clock called at construction");
  };
  const sh = createSimulatedShell({
    cwd: "/home/student",
    environment,
    now: throwing,
    initialFiles: { "seed.txt": "seeded\n" },
  });
  assert.equal(sh.getState().vfs.readFile("seed.txt"), "seeded\n");
  const fixed = createSimulatedShell({ cwd: "/home/student", environment });
  const dateOutput = fixed.execute("date +%Y").output;
  assert.equal(dateOutput, `${new Date().getUTCFullYear()}\n`);
});

test("redirect sink keeps writing to the opened inode after cd or rename", () => {
  const sh = shell();
  sh.execute("mkdir x");
  assert.equal(sh.execute("cd x && echo hi > f && cd .. && echo there >> x/f").exitCode, 0);
  assert.equal(sh.execute("cat x/f").output, "hi\nthere\n");
  assert.equal(sh.execute("echo one > g; mv g h; echo two >> h").exitCode, 0);
  assert.equal(sh.execute("cat h").output, "one\ntwo\n");
});

test("clear discards only earlier output on the line", () => {
  const sh = shell();
  const result = sh.execute("clear; echo after");
  assert.equal(result.output, "after\n");
  assert.equal(result.clear, true);
  const wiped = sh.execute("echo before; clear");
  assert.equal(wiped.output, "");
  assert.equal(wiped.clear, true);
});

test("type -a lists builtin and path, help derives from registry", () => {
  const sh = shell();
  assert.equal(sh.execute("type -a echo").output, "echo is a shell builtin\necho is /usr/bin/echo\n");
  assert.equal(sh.execute("type cd uname").output, "cd is a shell builtin\nuname is /usr/bin/uname\n");
  assert.equal(sh.execute("type -t ls").output, "file\n");
  const helpExport = sh.execute("help export");
  assert.equal(helpExport.exitCode, 0);
  assert.match(helpExport.output, /mark shell variables for export/);
  assert.match(helpExport.output, /export \[-np\]/);
  assert.match(helpExport.output, /-n unexport/);
  const helpList = sh.execute("help");
  assert.match(helpList.output, /chmod/);
});

test("user-created executable files are not run as builtin implementations", () => {
  const sh = shell();
  sh.execute("echo '#!/bin/bash' > ls && chmod +x ls");
  const result = sh.execute("./ls");
  assert.equal(result.exitCode, 126);
  assert.match(result.output, /script execution is not supported/);
  sh.execute("mkdir -p bin && cp ls bin/cat && chmod +x bin/cat 2>/dev/null; echo '#!/bin/bash' > bin/cat && chmod +x bin/cat");
  const pathResult = sh.execute("PATH=/home/student/bin; cat /etc/hostname");
  assert.equal(pathResult.exitCode, 126);
  assert.match(pathResult.output, /script execution is not supported/);
});

test("tar -C applies on create, symlinks round-trip, extraction ownership", () => {
  const sh = shell();
  sh.execute("mkdir -p data && echo x > data/f && ln -s f data/linkv");
  assert.equal(sh.execute("tar cf arch.tar -C data .").exitCode, 0);
  assert.equal(sh.execute("tar tf arch.tar").output.includes("linkv"), true);
  sh.execute("mkdir out");
  assert.equal(sh.execute("tar xf arch.tar -C out").exitCode, 0);
  assert.equal(sh.getState().vfs.isSymlink("out/linkv") || sh.getState().vfs.isSymlink("out/./linkv"), true);
  const stat = sh.getState().vfs.stat("out/f");
  assert.equal(stat?.owner, "student");
  assert.equal(sh.execute("cat out/f").output, "x\n");
});

test("sort -n treats non-numeric as zero, tr -s squeezes set2, ps unknown option errors", () => {
  const sh = shell();
  const sorted = sh.execute("printf '' 2>/dev/null; echo '10x' > n && echo 'abc' >> n && echo '2x' >> n && sort -n n");
  assert.equal(sorted.output, "abc\n2x\n10x\n");
  assert.equal(sh.execute("echo 'aaabbb' | tr -s ab xy").output, "xy\n");
  assert.equal(sh.execute("echo 'aabbcc' | tr -s a").output, "abbcc\n");
  const ps = sh.execute("ps -x");
  assert.equal(ps.exitCode, 1);
  assert.match(ps.output, /ps/);
});

test("ls groups file operands and prints nothing for an empty directory", () => {
  const sh = createSimulatedShell({ cwd: "/tmp", environment: { HOME: "/home/student", PATH: "/usr/bin" } });
  sh.execute("touch a b && mkdir empty");
  assert.equal(sh.execute("ls a b").output, "a  b\n");
  assert.equal(sh.execute("ls empty").output, "");
  assert.equal(sh.execute("ls b empty").output, "b\n\nempty:\n");
});
