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

test("path resolution, symlinks, dangling links, and symlink loops", () => {
  const sh = shell();
  assert.equal(sh.execute("mkdir docs && echo hello > docs/readme && ln -s docs/readme link").exitCode, 0);
  assert.equal(sh.execute("cat link").output, "hello\n");
  assert.equal(sh.execute("cd docs/../docs && pwd").output, "/home/student/docs\n");
  assert.equal(sh.execute("ln -s missing dangling").exitCode, 0);
  assert.equal(sh.getState().vfs.isSymlink("dangling"), true);
  assert.equal(sh.getState().vfs.readLink("dangling"), "missing");
  assert.equal(sh.execute("cat dangling").exitCode, 1);
  assert.equal(sh.execute("ln -s loop2 loop1 && ln -s loop1 loop2").exitCode, 0);
  const result = sh.execute("cat loop1");
  assert.equal(result.exitCode, 1);
  assert.match(result.output, /Too many levels of symbolic links/);
});

test("hard links share an inode and survive deleting the original", () => {
  const sh = shell();
  assert.equal(sh.execute("echo shared > original && ln original copy").exitCode, 0);
  const original = sh.getState().vfs.stat("original");
  const copy = sh.getState().vfs.stat("copy");
  assert.ok(original);
  assert.ok(copy);
  assert.equal(original.inode, copy.inode);
  assert.equal(copy.links, 2);
  assert.equal(sh.execute("rm original").exitCode, 0);
  assert.equal(sh.execute("cat copy").output, "shared\n");
  assert.equal(sh.getState().vfs.stat("copy")?.links, 1);
});

test("chmod octal and symbolic modes enforce permission denial", () => {
  const sh = shell();
  assert.equal(sh.execute("echo secret > protected").exitCode, 0);
  assert.equal(sh.execute("chmod 000 protected").exitCode, 0);
  assert.match(sh.execute("cat protected").output, /Permission denied/);
  assert.equal(sh.execute("chmod u+r protected").exitCode, 0);
  assert.equal(sh.execute("cat protected").output, "secret\n");
  assert.equal(sh.execute("chmod 4755 protected").exitCode, 0);
  assert.equal(sh.getState().vfs.stat("protected")?.mode, 0o4755);
});

test("student cannot write /etc but sudo can chown and then student can write", () => {
  const sh = shell();
  const denied = sh.execute("echo x > /etc/student-test");
  assert.equal(denied.exitCode, 1);
  assert.match(denied.output, /Permission denied/);
  assert.equal(sh.execute("sudo chown student /etc").exitCode, 0);
  assert.equal(sh.execute("echo x > /etc/student-test").exitCode, 0);
  assert.equal(sh.getState().vfs.readFile("/etc/student-test"), "x\n");
});

test("multi-stage pipeline cat grep cut produces root", () => {
  const sh = shell();
  const result = sh.execute("cat /etc/passwd | grep root | cut -d: -f1");
  assert.equal(result.exitCode, 0);
  assert.equal(result.output, "root\n");
  assert.equal(result.attempt.executed.length, 3);
  assert.equal(result.attempt.executed[1].argv[0], "grep");
});

test("output, input, and error redirection including ordering-sensitive 2>&1", () => {
  const sh = shell();
  assert.equal(sh.execute("echo one > out").output, "");
  assert.equal(sh.getState().vfs.readFile("out"), "one\n");
  assert.equal(sh.execute("echo two >> out").exitCode, 0);
  assert.equal(sh.getState().vfs.readFile("out"), "one\ntwo\n");
  assert.equal(sh.execute("cat < out").output, "one\ntwo\n");
  assert.equal(sh.execute("ls missing 2> err").exitCode, 1);
  assert.match(sh.getState().vfs.readFile("err") ?? "", /No such file/);
  assert.equal(sh.execute("ls missing >both 2>&1").exitCode, 1);
  assert.match(sh.getState().vfs.readFile("both") ?? "", /No such file/);
  assert.match(sh.execute("ls missing 2>&1 >file").output, /No such file/);
  assert.equal(sh.getState().vfs.readFile("file"), "");
  assert.equal(sh.execute("> created").exitCode, 0);
  assert.equal(sh.getState().vfs.exists("created"), true);
});

test("grep flags and BRE versus ERE semantics", () => {
  const sh = shell();
  sh.execute("echo 'alpha' > text; echo 'Beta' >> text; echo 'a+b' >> text; echo 'aaab' >> text");
  assert.equal(sh.execute("grep -i beta text").output, "Beta\n");
  assert.equal(sh.execute("grep -v alpha text").output, "Beta\na+b\naaab\n");
  assert.equal(sh.execute("grep -n alpha text").output, "1:alpha\n");
  assert.equal(sh.execute("grep -c a text").output, "4\n");
  assert.equal(sh.execute("grep \'a" + String.fromCharCode(92) + "+b\' text").output, "aaab\n");
  assert.equal(sh.execute("grep -E \'a+b\' text").output, "aaab\n");
  assert.equal(sh.execute("grep missing text").exitCode, 1);
});

test("sort uniq cut and tr", () => {
  const sh = shell();
  sh.execute("echo 'b' > letters; echo 'a' >> letters; echo 'a' >> letters");
  assert.equal(sh.execute("sort letters").output, "a\na\nb\n");
  assert.equal(sh.execute("sort -ru letters").output, "b\na\n");
  assert.equal(sh.execute("sort letters | uniq -c").output, "      2 a\n      1 b\n");
  assert.equal(sh.execute("echo 'x:y:z' | cut -d: -f2").output, "y\n");
  assert.equal(sh.execute("echo hello | tr a-z A-Z").output, "HELLO\n");
  assert.equal(sh.execute("echo hello | tr -d l").output, "heo\n");
  assert.equal(sh.execute("echo booook | tr -s o").output, "bok\n");
});

test("glob expansion, quoting, variables, chaining, cd and OLDPWD", () => {
  const sh = shell();
  sh.execute("touch alpha alps beta");
  assert.equal(sh.execute("echo a*").output, "alpha alps\n");
  assert.equal(sh.execute("echo 'a*'").output, "a*\n");
  assert.equal(sh.execute("echo \"a*\"").output, "a*\n");
  assert.equal(sh.execute("A=1; echo $A").output, "1\n");
  assert.equal(sh.execute("X='one two'; echo $X").output, "one two\n");
  assert.equal(sh.execute("X='one two'; echo \"$X\"").output, "one two\n");
  assert.equal(sh.execute("false || echo recovered").output, "recovered\n");
  assert.equal(sh.execute("true && echo yes").output, "yes\n");
  assert.equal(sh.execute("cd /tmp; pwd; cd /etc; cd -").output, "/tmp\n/tmp\n");
  assert.equal(sh.getState().cwd, "/tmp");
  assert.equal(sh.getState().variables.OLDPWD, "/etc");
});

test("pipeline stages do not leak shell state but file-system changes persist", () => {
  const sh = shell();
  assert.equal(sh.execute("cd /tmp | cat >/dev/null").exitCode, 0);
  assert.equal(sh.getState().cwd, "/home/student");
  assert.equal(sh.execute("echo data | tee piped >/dev/null").output, "");
  assert.equal(sh.getState().vfs.readFile("piped"), "data\n");
});

test("PATH lookup and explicit executable behavior", () => {
  const sh = shell();
  assert.equal(sh.execute("PATH=/x; ls").exitCode, 127);
  assert.match(sh.execute("PATH=/x; ls").output, /command not found/);
  assert.equal(sh.execute("PATH=/x; echo still-builtin").output, "still-builtin\n");
  assert.equal(sh.execute("/usr/bin/ls /etc/passwd").output, "/etc/passwd\n");
  sh.execute("echo script > mine; /usr/bin/chmod +x mine");
  const result = sh.execute("./mine");
  assert.equal(result.exitCode, 126);
  assert.match(result.output, /script execution is not supported/);
});
