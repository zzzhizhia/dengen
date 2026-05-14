import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

export interface DengenConfig {
  openCommand: string;
}

const DEFAULT_CONFIG: DengenConfig = {
  openCommand: "auto",
};

function getConfigDir(): string {
  const base = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(base, "dengen");
}

function getConfigPath(): string {
  return join(getConfigDir(), "config.json");
}

export function getConfig(): DengenConfig {
  try {
    const raw = readFileSync(getConfigPath(), "utf-8");
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function setConfig(updates: Partial<DengenConfig>): DengenConfig {
  const current = getConfig();
  const next = { ...current, ...updates };
  const dir = getConfigDir();
  mkdirSync(dir, { recursive: true });
  writeFileSync(getConfigPath(), JSON.stringify(next, null, 2) + "\n");
  return next;
}
