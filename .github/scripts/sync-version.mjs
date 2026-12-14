#!/usr/bin/env node
/**
 * Synchronizes or validates version consistency across:
 *   - package.json
 *   - src-tauri/tauri.conf.json
 *   - src-tauri/Cargo.toml
 *   - src-tauri/Cargo.lock
 *
 * Usage:
 *   node .github/scripts/sync-version.mjs <version> [repo-dir]
 *   node .github/scripts/sync-version.mjs --check [repo-dir]
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const positional = args.filter((a) => a !== "--check");

if (checkOnly) {
  const repoDir = path.resolve(positional[0] || ".");
  const versions = {};

  const pkgPath = path.join(repoDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    versions["package.json"] = JSON.parse(fs.readFileSync(pkgPath, "utf8")).version;
  }

  const tauriPath = path.join(repoDir, "src-tauri", "tauri.conf.json");
  if (fs.existsSync(tauriPath)) {
    versions["src-tauri/tauri.conf.json"] = JSON.parse(
      fs.readFileSync(tauriPath, "utf8"),
    ).version;
  }

  const cargoPath = path.join(repoDir, "src-tauri", "Cargo.toml");
  if (fs.existsSync(cargoPath)) {
    const cargo = fs.readFileSync(cargoPath, "utf8");
    const m = cargo.match(/^version = "([^"]+)"/m);
    if (m) versions["src-tauri/Cargo.toml"] = m[1];
  }

  const lockPath = path.join(repoDir, "src-tauri", "Cargo.lock");
  if (fs.existsSync(lockPath)) {
    const lock = fs.readFileSync(lockPath, "utf8");
    const m = lock.match(/\[\[package\]\]\r?\nname = "vexil"\r?\nversion = "([^"]+)"/);
    if (m) versions["src-tauri/Cargo.lock"] = m[1];
  }

  const unique = new Set(Object.values(versions));
  if (unique.size !== 1) {
    console.error("Version mismatch across manifests:", versions);
    process.exit(1);
  }
  console.log(`All manifest versions match (${[...unique][0]}):`, versions);
  process.exit(0);
}

const raw = (positional[0] || "").replace(/^v/, "").trim();
if (!raw) {
  console.error("Usage: sync-version.mjs <version> [repo-dir]");
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(raw)) {
  console.error(`Invalid semver version: ${raw}`);
  process.exit(1);
}

const repoDir = path.resolve(positional[1] || ".");

const pkgPath = path.join(repoDir, "package.json");
if (fs.existsSync(pkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  pkg.version = raw;
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
}

const tauriPath = path.join(repoDir, "src-tauri", "tauri.conf.json");
if (fs.existsSync(tauriPath)) {
  const conf = JSON.parse(fs.readFileSync(tauriPath, "utf8"));
  conf.version = raw;
  fs.writeFileSync(tauriPath, `${JSON.stringify(conf, null, 2)}\n`);
}

const cargoPath = path.join(repoDir, "src-tauri", "Cargo.toml");
if (fs.existsSync(cargoPath)) {
  let cargo = fs.readFileSync(cargoPath, "utf8");
  cargo = cargo.replace(/^version = "[^"]+"/m, `version = "${raw}"`);
  fs.writeFileSync(cargoPath, cargo);
}

const lockPath = path.join(repoDir, "src-tauri", "Cargo.lock");
if (fs.existsSync(lockPath)) {
  const lock = fs.readFileSync(lockPath, "utf8");
  const updatedLock = lock.replace(
    /(\[\[package\]\]\r?\nname = "vexil"\r?\nversion = ")[^"]+(")/,
    `$1${raw}$2`,
  );
  if (updatedLock !== lock) {
    fs.writeFileSync(lockPath, updatedLock);
  }
}

console.log(`Synchronized workspace version to ${raw}`);
