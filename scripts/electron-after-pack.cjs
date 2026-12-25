const fs = require("node:fs");
const path = require("node:path");

function copyRecursive(src, dest) {
  let stat;
  try {
    stat = fs.statSync(src); // follows symlinks safely
  } catch {
    return; // skip dangling symlink
  }

  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
    return;
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function hoistDir(srcDir, destRoot) {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry === ".pnpm" || entry === ".bin") continue;
    const fullSrc = path.join(srcDir, entry);

    if (entry.startsWith("@")) {
      let scopeStat;
      try {
        scopeStat = fs.statSync(fullSrc);
      } catch {
        continue;
      }
      if (!scopeStat.isDirectory()) continue;
      for (const scopedName of fs.readdirSync(fullSrc)) {
        const scopedSrc = path.join(fullSrc, scopedName);
        const scopedDest = path.join(destRoot, entry, scopedName);
        if (!fs.existsSync(scopedDest)) {
          copyRecursive(scopedSrc, scopedDest);
        }
      }
    } else {
      const fullDest = path.join(destRoot, entry);
      if (!fs.existsSync(fullDest)) {
        copyRecursive(fullSrc, fullDest);
      }
    }
  }
}

/**
 * electron-builder omits nested node_modules inside extraResources, and pnpm's
 * symlinked .pnpm layout breaks when dereferenced naively or moved to another
 * directory. Hoist every traced package from .next/standalone/node_modules/.pnpm
 * cleanly into a flat resources/standalone/node_modules directory.
 */
module.exports = async function afterPack(context) {
  const srcNodeModules = path.join(
    context.packager.projectDir,
    ".next",
    "standalone",
    "node_modules"
  );
  const destNodeModules = path.join(
    context.appOutDir,
    "resources",
    "standalone",
    "node_modules"
  );

  if (!fs.existsSync(srcNodeModules)) {
    console.warn(`[afterPack] Missing ${srcNodeModules}; skipping copy.`);
    return;
  }

  fs.rmSync(destNodeModules, { recursive: true, force: true });
  fs.mkdirSync(destNodeModules, { recursive: true });

  // 1. Copy top-level entries (excluding .pnpm so we hoist cleanly)
  hoistDir(srcNodeModules, destNodeModules);

  // 2. Hoist every package inside .pnpm/*/node_modules/*
  const pnpmDir = path.join(srcNodeModules, ".pnpm");
  if (fs.existsSync(pnpmDir)) {
    for (const pkgEntry of fs.readdirSync(pnpmDir)) {
      const nestedModules = path.join(pnpmDir, pkgEntry, "node_modules");
      hoistDir(nestedModules, destNodeModules);
    }
  }

  console.log(`[afterPack] Hoisted standalone node_modules -> ${destNodeModules}`);
};
