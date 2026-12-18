import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// Git calls pre-commit before writing COMMIT_EDITMSG. Only inspect the
// invoking Git process, never a previous message or the full process list.
function gitArguments() {
  if (process.platform === "linux") {
    const args = fs.readFileSync("/proc/" + process.ppid + "/cmdline", "utf8").split("\0");
    return path.basename(args[0]) === "git" ? args.slice(1, -1) : [];
  }
  if (process.platform !== "win32") return [];

  // Git for Windows may keep the hook's sh.exe between node and git.
  const query = [
    "[Console]::OutputEncoding = [Text.Encoding]::UTF8",
    "$parentId = " + process.ppid,
    "for ($i = 0; $i -lt 3; $i++) {",
    "  $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $parentId) -ErrorAction Stop",
    "  if ($p.Name -eq 'git.exe') { [Console]::Write($p.CommandLine); break }",
    "  if ($p.Name -notin @('sh.exe','bash.exe')) { break }",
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

export function messageFromArgs(args) {
  const start = args.indexOf("commit");
  if (start === -1) return "";
  const parts = [];
  for (let i = start + 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") break;
    if (arg === "--no-message") parts.length = 0;
    else if (arg.startsWith("--message=")) parts.push(arg.slice(10));
    else if (arg === "--message" || /^-[aqsv]+m$/.test(arg) || arg === "-m") {
      parts.push(args[++i] ?? "");
    } else if (/^-[aqsv]*m./s.test(arg)) parts.push(arg.replace(/^-[aqsv]*m/, ""));
    else if (["--author", "--date", "--trailer", "--cleanup", "--template", "-t"].includes(arg)) i++;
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
