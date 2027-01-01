import type { CommandImplementation, CommandSpec } from "@/lib/vfs/types";
import { cdCommand, lsCommand, pwdCommand } from "@/lib/vfs/commands/navigation";
import { cpCommand, mkdirCommand, mvCommand, rmCommand, rmdirCommand, touchCommand } from "@/lib/vfs/commands/files";
import { chmodCommand, chownCommand, lnCommand, statCommand } from "@/lib/vfs/commands/links-perms";
import { catCommand, cutCommand, headCommand, nlCommand, sortCommand, tailCommand, teeCommand, trCommand, uniqCommand, wcCommand } from "@/lib/vfs/commands/text";
import { findCommand, grepCommand } from "@/lib/vfs/commands/search";
import { echoCommand, exportCommand, falseCommand, historyCommand, setCommand, trueCommand, unsetCommand } from "@/lib/vfs/commands/shell-builtins";
import { envCommand, printenvCommand, typeCommand, whichCommand } from "@/lib/vfs/commands/env";
import { createManualCommands, type ManualMetadata } from "@/lib/vfs/commands/man";
import { dateCommand, hostnameCommand, idCommand, killCommand, psCommand, unameCommand, whoamiCommand } from "@/lib/vfs/commands/system";
import { tarCommand } from "@/lib/vfs/commands/tar";
import { clearCommand, helpCommand, sudoCommand } from "@/lib/vfs/commands/sudo";

type Entry = [string, CommandSpec["kind"], CommandImplementation, string, string, readonly string[]];

const baseEntries: Entry[] = [
  ["pwd", "builtin", pwdCommand, "print name of current/working directory", "pwd [-LP]", ["-L logical path", "-P physical path"]],
  ["cd", "builtin", cdCommand, "change the shell working directory", "cd [dir]", ["- previous directory"]],
  ["ls", "external", lsCommand, "list directory contents", "ls [options] [file...]", ["-l long format", "-a include dotfiles", "-h human sizes", "-i inode", "-R recursive", "-d directory itself", "-1 one per line"]],
  ["mkdir", "external", mkdirCommand, "make directories", "mkdir [-p] directory...", ["-p create parents"]],
  ["rmdir", "external", rmdirCommand, "remove empty directories", "rmdir directory...", []],
  ["touch", "external", touchCommand, "change file timestamps or create files", "touch file...", []],
  ["cp", "external", cpCommand, "copy files and directories", "cp [-r] source... target", ["-r recursive"]],
  ["mv", "external", mvCommand, "move or rename files", "mv source... target", []],
  ["rm", "external", rmCommand, "remove files or directories", "rm [-rf] file...", ["-r recursive", "-f force"]],
  ["ln", "external", lnCommand, "make links between files", "ln [-sf] target link", ["-s symbolic", "-f force"]],
  ["stat", "external", statCommand, "display file status", "stat file...", []],
  ["chmod", "external", chmodCommand, "change file mode bits", "chmod [-R] mode file...", ["-R recursive"]],
  ["chown", "external", chownCommand, "change file owner and group", "chown [-R] owner[:group] file...", ["-R recursive"]],
  ["cat", "external", catCommand, "concatenate files and print", "cat [-n] [file...]", ["-n number lines"]],
  ["head", "external", headCommand, "output the first part of files", "head [-n count] [file...]", ["-n lines"]],
  ["tail", "external", tailCommand, "output the last part of files", "tail [-n count] [file...]", ["-n lines", "-n +N from line N"]],
  ["wc", "external", wcCommand, "print line, word, and byte counts", "wc [-lwc] [file...]", ["-l lines", "-w words", "-c bytes"]],
  ["sort", "external", sortCommand, "sort lines of text", "sort [-rnu] [-t separator] [-k keydef]... [file...]", ["-r reverse", "-n numeric", "-u unique", "-t field separator", "-k sort key"]],
  ["nl", "external", nlCommand, "number lines of files", "nl [-b style] [-s separator] [file...]", ["-b numbering style", "-s number separator"]],
  ["uniq", "external", uniqCommand, "omit repeated adjacent lines", "uniq [-c] [input]", ["-c count repetitions"]],
  ["cut", "external", cutCommand, "remove sections from each line", "cut -d delimiter -f list [file...]", ["-d delimiter", "-f fields"]],
  ["tr", "external", trCommand, "translate or delete characters", "tr [-ds] set1 [set2]", ["-d delete", "-s squeeze repeats"]],
  ["tee", "external", teeCommand, "read stdin and write to stdout and files", "tee [-a] file...", ["-a append"]],
  ["grep", "external", grepCommand, "print lines matching a pattern", "grep [options] pattern [file...]", ["-i ignore case", "-v invert", "-n line numbers", "-c count", "-E extended regexp", "-r recursive"]],
  ["find", "external", findCommand, "search for files in a directory hierarchy", "find [path...] [-name pattern] [-type fdl]", ["-name glob", "-type type"]],
  ["echo", "builtin", echoCommand, "display a line of text", "echo [-neE] [string...]", ["-n no newline", "-e escapes", "-E no escapes"]],
  ["export", "builtin", exportCommand, "mark shell variables for export", "export [-np] [name[=value]...]", ["-p print", "-n unexport"]],
  ["set", "builtin", setCommand, "set or unset shell values and options", "set [-x|+x|-o]", ["-x trace", "-o options"]],
  ["unset", "builtin", unsetCommand, "unset shell variables", "unset [-vf] name...", ["-v variable", "-f function"]],
  ["history", "builtin", historyCommand, "display or manipulate history", "history [-c] [n]", ["-c clear"]],
  ["true", "builtin", trueCommand, "return a successful result", "true", []],
  ["false", "builtin", falseCommand, "return an unsuccessful result", "false", []],
  ["env", "external", envCommand, "run a program in a modified environment", "env [name=value]... [command]", []],
  ["printenv", "external", printenvCommand, "print all or part of environment", "printenv [name...]", []],
  ["type", "builtin", typeCommand, "display how a command name is interpreted", "type [-at] name...", ["-a all", "-t terse"]],
  ["which", "external", whichCommand, "locate a command", "which [-a] name...", ["-a all matches"]],
  ["uname", "external", unameCommand, "print system information", "uname [options]", ["-s kernel name", "-r release", "-m machine", "-a all"]],
  ["whoami", "external", whoamiCommand, "print effective user name", "whoami", []],
  ["id", "external", idCommand, "print user and group information", "id [user]", []],
  ["hostname", "external", hostnameCommand, "show system host name", "hostname", []],
  ["date", "external", dateCommand, "print or set the system date and time", "date [+format]", ["%F full date", "%T time"]],
  ["ps", "external", psCommand, "report process status", "ps [aux|-ef|-e]", []],
  ["kill", "builtin", killCommand, "send a signal to processes", "kill [-signal] pid...", ["-l list signals"]],
  ["tar", "external", tarCommand, "an archiving utility", "tar [cxt][zv]f archive [file...]", ["c create", "t list", "x extract", "v verbose", "-C directory"]],
  ["sudo", "external", sudoCommand, "execute a command as root", "sudo command [argument...]", []],
  ["help", "builtin", helpCommand, "display simulator help", "help [command]", []],
  ["clear", "external", clearCommand, "clear the terminal screen", "clear", []],
];

const metadata: ManualMetadata[] = baseEntries.map(([name, , , summary, synopsis, options]) => ({ name, summary, synopsis, options }));
const manuals = createManualCommands(metadata);
const manualEntries: Entry[] = [
  ["man", "external", manuals.man, "display manual pages", "man [section] name", ["-k apropos", "-f whatis"]],
  ["whatis", "external", manuals.whatis, "display one-line manual descriptions", "whatis name...", []],
  ["apropos", "external", manuals.apropos, "search manual page names and descriptions", "apropos keyword", []],
];
metadata.push(...manualEntries.map(([name, , , summary, synopsis, options]) => ({ name, summary, synopsis, options })));

export const commandSpecs: readonly CommandSpec[] = [...baseEntries, ...manualEntries].map(([name, kind, run, summary, synopsis, options]) => ({ name, kind, run, summary, synopsis, options }));
export const commandRegistry = new Map(commandSpecs.map((spec) => [spec.name, spec]));
export const externalCommandNames = commandSpecs.filter((spec) => spec.kind === "external").map((spec) => spec.name);
export const unsupportedRealNames = new Set(["alias", "bash", "sh", "source", ".", "eval", "exec", "read", "printf", "test", "[", "vim", "nano", "less", "more", "gzip", "gunzip", "ssh", "su", "apt", "mount", "umount", "dd", "df", "du", "sed", "awk"]);
