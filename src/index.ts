import { realpathSync } from "node:fs";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { input } from "@inquirer/prompts";
import pc from "picocolors";

import { generateFilename } from "./denote.js";
import { getConfig, setConfig } from "./config.js";
import { openFile } from "./open.js";

const HELP = `dengen — generate files with Denote naming convention

Usage:
  dengen                          Interactive mode
  dengen new <title> [options]    Non-interactive mode
  dengen config                   Show current config
  dengen config open <command>    Set open command ("auto" for OS default)
  dengen --help, -h               Show this help

Options (new):
  --tags, -t <tags>    Comma-separated tags
  --ext, -e <ext>      File extension (default: org)
  --dir, -d <dir>      Output directory (default: current dir)
  --no-open            Skip opening the file after creation

Examples:
  dengen
  dengen new "Meeting notes" --tags work,project --ext md
  dengen config open code
  dengen config open auto`;

function withQuit<C, T>(
  prompt: (config: C, context?: { signal?: AbortSignal }) => Promise<T>,
  config: C,
): Promise<T> {
  const ac = new AbortController();
  const onData = (chunk: Buffer) => {
    if (chunk.toString() === "q") ac.abort();
  };
  process.stdin.on("data", onData);
  return prompt(config, { signal: ac.signal }).finally(() => {
    process.stdin.off("data", onData);
  });
}

async function cmdInteractive(): Promise<void> {
  console.log(pc.dim("dengen — Denote file generator (q to quit at any prompt)\n"));

  const title = await withQuit(input, {
    message: "Title",
    validate: (v: string) => v.trim().length > 0 || "Title is required",
  });

  const tagsRaw = await withQuit(input, {
    message: "Tags (comma-separated, enter to skip)",
  }) as string;
  const tags = tagsRaw
    .split(",")
    .map((t: string) => t.trim())
    .filter(Boolean);

  const ext = await withQuit(input, {
    message: "Extension",
    default: "org",
  }) as string;

  const filename = generateFilename(title, tags, ext);
  const cwd = process.cwd();
  const filepath = resolve(cwd, filename);
  writeFileSync(filepath, "", "utf-8");
  console.log(pc.green(`Created: ${filename}`));

  const config = getConfig();
  if (config.openCommand !== "none") {
    try {
      openFile(filepath, config.openCommand);
      console.log(pc.dim(`Opened with: ${config.openCommand === "auto" ? "OS default" : config.openCommand}`));
    } catch (err: any) {
      console.log(pc.yellow(err.message));
    }
  }
}

function parseArgs(args: string[]): Record<string, string | boolean> {
  const opts: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--tags" || a === "-t") {
      opts.tags = args[++i] ?? "";
    } else if (a === "--ext" || a === "-e") {
      opts.ext = args[++i] ?? "org";
    } else if (a === "--dir" || a === "-d") {
      opts.dir = args[++i] ?? "";
    } else if (a === "--no-open") {
      opts["no-open"] = true;
    }
  }
  return opts;
}

function positionalAfterFlags(args: string[]): string[] {
  const skip = new Set(["--tags", "-t", "--ext", "-e", "--dir", "-d"]);
  const pos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--no-open") continue;
    if (skip.has(args[i])) {
      i++;
      continue;
    }
    if (!args[i].startsWith("-")) {
      pos.push(args[i]);
    }
  }
  return pos;
}

async function cmdNew(args: string[]): Promise<void> {
  const pos = positionalAfterFlags(args);
  const title = pos[0];
  if (!title) {
    console.log(pc.red("Title is required. Usage: dengen new <title> [--tags ...] [--ext ...]"));
    process.exit(1);
  }

  const opts = parseArgs(args);
  const tags = typeof opts.tags === "string" ? opts.tags.split(",").map(t => t.trim()).filter(Boolean) : [];
  const ext = (typeof opts.ext === "string" ? opts.ext : "org");
  const dir = typeof opts.dir === "string" ? resolve(opts.dir) : process.cwd();
  const noOpen = opts["no-open"] === true;

  const filename = generateFilename(title, tags, ext);
  const filepath = resolve(dir, filename);
  writeFileSync(filepath, "", "utf-8");
  console.log(pc.green(`Created: ${filepath}`));

  if (!noOpen) {
    const config = getConfig();
    if (config.openCommand !== "none") {
      try {
        openFile(filepath, config.openCommand);
      } catch (err: any) {
        console.log(pc.yellow(err.message));
      }
    }
  }
}

async function cmdConfig(args: string[]): Promise<void> {
  if (args[0] === "open") {
    const cmd = args[1];
    if (!cmd) {
      const config = getConfig();
      console.log(`openCommand: ${pc.bold(config.openCommand)}`);
      console.log(pc.dim('Use "dengen config open <command>" to set, or "auto" for OS default'));
      return;
    }
    const next = setConfig({ openCommand: cmd });
    console.log(pc.green(`openCommand set to: ${pc.bold(next.openCommand)}`));
  } else {
    const config = getConfig();
    console.log(pc.bold("Current config:"));
    console.log(`  openCommand: ${config.openCommand}`);
    console.log(pc.dim('\n  dengen config open <command>   Set open command'));
    console.log(pc.dim('  dengen config open auto        Use OS default'));
    console.log(pc.dim('  dengen config open none        Disable auto-open'));
  }
}

async function main(): Promise<void> {
  const [cmd, ...args] = process.argv.slice(2);

  if (cmd === "--help" || cmd === "-h") {
    console.log(HELP);
    return;
  }

  if (cmd === "new") return cmdNew(args);
  if (cmd === "config") return cmdConfig(args);

  if (cmd && !cmd.startsWith("-")) {
    console.log(pc.yellow(`Unknown command: ${cmd}`));
    console.log(HELP);
    process.exit(1);
  }

  return cmdInteractive();
}

// --- Entry guard ---
const currentFile = fileURLToPath(import.meta.url);
const isDirectRun =
  process.argv[1] != null &&
  resolve(realpathSync(process.argv[1])) === currentFile;

if (isDirectRun) {
  main().catch((err) => {
    if (err?.name === "ExitPromptError") process.exit(0);
    console.error(err.message || err);
    process.exit(1);
  });
}
