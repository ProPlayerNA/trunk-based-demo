import { readFileSync } from 'node:fs';

// Defaults live in git, so flipping a flag is a reviewed, revertable PR.
export const flags = JSON.parse(readFileSync(new URL('../flags.json', import.meta.url), 'utf8'));

// FLAG_<NAME>=true|false overrides the default per environment (e.g. on in staging, off in prod).
export function isEnabled(name, env = process.env, defs = flags) {
  if (!(name in defs)) throw new Error(`Unknown flag: ${name}`);
  const override = env[`FLAG_${name.toUpperCase()}`];
  return override === undefined ? defs[name].enabled : override === 'true';
}

// Flags are debt: each carries a remove_by date and CI fails once it has passed.
export function staleFlags(defs = flags, today = new Date().toISOString().slice(0, 10)) {
  return Object.entries(defs).filter(([, f]) => f.remove_by < today).map(([name]) => name);
}
