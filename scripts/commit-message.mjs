import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// Git calls pre-commit before writing COMMIT_EDITMSG. Only inspect the
// invoking Git process, never a previous message or the full process list.
function gitArguments() {
  if (process.platform === "linux") {
    let pid = String(process.ppid);
    for (let i = 0; i < 3; i++) {
      const cmdline = fs.readFileSync("/proc/" + pid + "/cmdline", "utf8").split("\0");
      const name = path.basename(cmdline[0] || "");
      if (name === "git") return cmdline.slice(1, -1);
      if (!["sh", "bash", "dash"].includes(name)) return [];
      const stat = fs.readFileSync("/proc/" + pid + "/stat", "utf8");
      const afterComm = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
      pid = afterComm[1];
      if (!pid || pid === "0") return [];
    }
    return [];
  }
  if (process.platform === "darwin") {
    let pid = String(process.ppid);
    for (let i = 0; i < 3; i++) {
      const res = spawnSync("ps", ["-o", "ppid=,comm=,args=", "-p", pid], {
        encoding: "utf8", timeout: 5000,
      });
      if (res.status !== 0) return [];
      const line = (res.stdout || "").trim();
      const m = line.match(/^(\d+)\s+(\S+)\s+([\s\S]+)$/);
      if (!m) return [];
      const [, nextPid, comm, fullArgs] = m;
      const name = path.basename(comm);
      if (name === "git") return splitWindowsArgs(fullArgs).slice(1);
      if (!["sh", "bash", "zsh", "dash"].includes(name)) return [];
      pid = nextPid;
    }
    return [];
  }
  if (process.platform !== "win32") return [];

  // Git for Windows may keep the hook's sh.exe between node and git.
  const query = [
    "[Console]::OutputEncoding = [Text.Encoding]::UTF8",
    "$parentId = " + process.ppid,
    "for ($i = 0; $i -lt 3; $i++) {",
    "  $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $parentId) -ErrorAction Stop",
    "  if ($p.Name -eq 'git.exe') { [Console]::Write($p.CommandLine); break }",
    "  if ($p.Name -notin @('sh.exe','bash.exe','dash.exe','cmd.exe','pwsh.exe')) { break }",
    "  $parentId = $p.ParentProcessId",
    "}",
  ].join("\n");
  const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", query], {
    windowsHide: true, encoding: "utf8", timeout: 5000,
  });
  return result.status === 0 ? splitWindowsArgs(result.stdout).slice(1) : [];
}

// Backslashes are literal unless immediately followed by a double quote.
export function splitWindowsArgs(line) {
  const args = [];
  let quoted = false;
  let value = "";
  let active = false;
  for (let i = 0; i < line.length; i++) {
    if (!quoted && /[ \t]/.test(line[i])) {
      if (active) args.push(value);
      value = "";
      active = false;
      continue;
    }
    active = true;
    let count = 0;
    while (line[i] === "\\") {
      count++;
      i++;
    }
    if (line[i] === '"') {
      value += "\\".repeat(Math.floor(count / 2));
      if (count % 2) value += '"';
      else quoted = !quoted;
    } else {
      value += "\\".repeat(count);
      if (!quoted && /[ \t]/.test(line[i])) i--;
      else if (i < line.length) value += line[i];
    }
  }
  if (active) args.push(value);
  return args;
}

function findCommitIndex(args) {
  const valueFlags = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--super-prefix", "--config-env"]);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (i === 0 && /(?:^|[\\/])git(?:\.exe)?$/i.test(arg)) continue;
    if (arg === "--") return -1;
    if (arg === "commit") return i;
    if (valueFlags.has(arg)) {
      i++;
      continue;
    }
    if (arg.startsWith("-")) continue;
    return -1;
  }
  return -1;
}

export function messageFromArgs(args) {
  const start = findCommitIndex(args);
  if (start === -1) return "";
  const parts = [];
  for (let i = start + 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") break;
    if (arg === "--no-message") parts.length = 0;
    else if (arg.startsWith("--message=")) parts.push(arg.slice(10));
    else if (arg === "--message" || /^-[a-bd-eg-zA-BD-EG-Z]*m$/.test(arg)) {
      parts.push(args[++i] ?? "");
    } else if (/^-[a-bd-eg-zA-BD-EG-Z]*m./s.test(arg)) {
      parts.push(arg.replace(/^-[a-bd-eg-zA-BD-EG-Z]*m/, ""));
    } else if (["--author", "--date", "--trailer", "--cleanup", "--template", "-t", "-F", "--file", "-C", "-c", "-u"].includes(arg)) i++;
  }
  return parts.join("\n\n").trim();
}

export function nativeMessage() {
  try {
    return messageFromArgs(gitArguments());
  } catch {
    // Restricted /proc or unavailable process metadata.
    return "";
  }
}
