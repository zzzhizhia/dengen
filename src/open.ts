import { execFileSync } from "node:child_process";
import { platform } from "node:os";
import { existsSync } from "node:fs";

function detectCommand(): string {
  switch (platform()) {
    case "darwin":
      return "open";
    case "linux":
    case "freebsd":
      return "xdg-open";
    case "win32":
      return "start";
    default:
      throw new Error(`Unsupported platform: ${platform()}`);
  }
}

export function openFile(filepath: string, command?: string): void {
  const abs = existsSync(filepath)
    ? filepath
    : `${filepath}${filepath.includes(".") ? "" : ".org"}`;
  if (!existsSync(abs)) {
    throw new Error(`File not found: ${abs}`);
  }
  const cmd = command && command !== "auto" ? command : detectCommand();
  try {
    execFileSync(cmd, [abs], { stdio: "ignore" });
  } catch {
    throw new Error(
      `Failed to open "${abs}" with "${cmd}". Check your open config: dengen config open <command>`,
    );
  }
}
