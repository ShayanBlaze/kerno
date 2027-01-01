import assert from "node:assert/strict";
import test from "node:test";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";
import { chapter1031 } from "@/content/chapters/103.1";

const environment = chapter1031.lab.environment;

function shell() {
  return createSimulatedShell({ cwd: chapter1031.lab.initialDirectory, environment, initialFiles: chapter1031.lab.initialFiles });
}

test("tar create list extract round trip", () => {
  const sh = shell();
  assert.equal(sh.execute("mkdir project && echo alpha > project/a.txt && mkdir project/sub && echo beta > project/sub/b.txt").exitCode, 0);
  assert.equal(sh.execute("tar cf bundle.tar project").exitCode, 0);
  const listed = sh.execute("tar tf bundle.tar");
  assert.equal(listed.exitCode, 0);
  assert.match(listed.output, /project\/a\.txt/);
  assert.equal(sh.execute("rm -r project && mkdir extract && tar xf bundle.tar -C extract").exitCode, 0);
  assert.equal(sh.getState().vfs.readFile("extract/project/a.txt"), "alpha\n");
  assert.equal(sh.getState().vfs.readFile("extract/project/sub/b.txt"), "beta\n");
});

test("completion completes commands and VFS paths", () => {
  const sh = shell();
  const command = sh.complete("una", 3);
  assert.equal(command.line, "uname ");
  sh.execute("mkdir projects && touch projects/alpha.txt");
  const path = sh.complete("cat projects/al", 15);
  assert.equal(path.line, "cat projects/alpha.txt ");
  const ambiguous = sh.complete("c", 1);
  assert.ok(ambiguous.candidates.includes("cat"));
  assert.ok(ambiguous.candidates.includes("cd"));
});

test("initialFiles creates parents, ownership, content, directories, modes, and symlinks", () => {
  const sh = createSimulatedShell({
    cwd: "/home/student",
    environment,
    initialFiles: {
      "practice/nested/file.txt": "hello\n",
      "/opt/shared": { directory: true, mode: 0o777 },
      "link": { symlinkTo: "practice/nested/file.txt" },
      "private": { content: "x", mode: 0o600 },
    },
  });
  assert.equal(sh.getState().vfs.readFile("practice/nested/file.txt"), "hello\n");
  assert.equal(sh.getState().vfs.stat("practice/nested/file.txt")?.owner, "student");
  assert.equal(sh.getState().vfs.stat("/opt/shared")?.type, "directory");
  assert.equal(sh.getState().vfs.stat("private")?.mode, 0o600);
  assert.equal(sh.execute("cat link").output, "hello\n");
});

test("all 103.1 mission validators pass for real sample solutions", () => {
  for (const mission of chapter1031.lab.missions) {
    const sh = shell();
    const result = sh.execute(mission.sampleSolution);
    assert.equal(mission.validate(result.attempt), true, mission.id);
  }
});

test("103.1 mission validators reject wrong input", () => {
  const [kernel, typeMission, variable] = chapter1031.lab.missions;
  assert.equal(kernel.validate(shell().execute("uname -s").attempt), false);
  assert.equal(typeMission.validate(shell().execute("type cd").attempt), false);
  assert.equal(variable.validate(shell().execute("LAB_NAME=kerno").attempt), false);
});

test("preserved quoting expansion assignment and unsupported syntax behaviour", () => {
  const sh = shell();
  assert.equal(sh.execute("NAME=kerno; echo \"Hello $NAME\"").output, "Hello kerno\n");
  assert.equal(sh.execute("echo 'Hello $NAME'").output, "Hello $NAME\n");
  assert.equal(sh.execute("echo Hello " + String.fromCharCode(92) + "$NAME").output, "Hello $NAME\n");
  assert.equal(sh.execute("echo $?").output, "0\n");
  assert.equal(sh.execute("false; echo $?").output, "1\n");
  assert.equal(sh.execute("A=one" + String.fromCharCode(92) + " two; echo \"$A\"").output, "one two\n");
  assert.equal(sh.execute("VAR=~; echo $VAR").output, "/home/student\n");
  assert.equal(sh.execute("echo hi # comment").output, "hi\n");
  for (const line of ["echo $(x)", "echo `x`", "(echo x)", "echo x &", "cat <<EOF", "echo $1", "echo !!"]) {
    const result = sh.execute(line);
    assert.equal(result.exitCode, 2, line);
    assert.equal(result.output, "bash: syntax not supported in this simulator\n", line);
  }
});

test("clear discards prior output on the same line and interrupt sets status 130", () => {
  const sh = shell();
  const result = sh.execute("echo before; clear");
  assert.equal(result.output, "");
  assert.equal(result.clear, true);
  sh.interrupt();
  assert.equal(sh.execute("echo $?").output, "130\n");
});

test("shell builtins env export printenv set unset type which and uname", () => {
  const sh = shell();
  assert.equal(sh.execute("export LAB_NAME=kerno; printenv LAB_NAME").output, "kerno\n");
  assert.equal(sh.execute("env NAME=value printenv NAME").output, "value\n");
  assert.equal(sh.execute("export -n LAB_NAME; printenv LAB_NAME").exitCode, 1);
  assert.match(sh.execute("set").output, /HOME=\/home\/student/);
  assert.equal(sh.execute("unset LAB_NAME; echo ${LAB_NAME}").output, "\n");
  assert.equal(sh.execute("type -t cd").output, "builtin\n");
  assert.equal(sh.execute("type cd uname").output, "cd is a shell builtin\nuname is /usr/bin/uname\n");
  assert.equal(sh.execute("which uname").output, "/usr/bin/uname\n");
  assert.equal(sh.execute("uname").output, "Linux\n");
  assert.equal(sh.execute("uname -r").output, "6.1.0-18-amd64\n");
});
