#!/usr/bin/env node
/**
 * Generates release notes (`RELEASE_NOTES.md`) and concise in-app updater notes
 * from git history in `priyaranjan-sahu/vexil`.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const opts = {
    repoDir: ".",
    version: "",
    prevTag: "",
    output: "",
    updaterOutput: "",
    unreleased: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--repo-dir" && argv[i + 1]) {
      opts.repoDir = argv[++i];
    } else if (arg === "--version" && argv[i + 1]) {
      opts.version = argv[++i];
    } else if (arg === "--prev-tag" && argv[i + 1]) {
      opts.prevTag = argv[++i];
    } else if (arg === "--output" && argv[i + 1]) {
      opts.output = argv[++i];
    } else if (arg === "--updater-output" && argv[i + 1]) {
      opts.updaterOutput = argv[++i];
    } else if (arg === "--unreleased") {
      opts.unreleased = true;
    }
  }
  return opts;
}

function git(repoDir, args) {
  try {
    return execFileSync("git", args, {
      cwd: repoDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    return "";
  }
}

function readRepoVersion(repoDir) {
  const confPath = path.join(repoDir, "src-tauri", "tauri.conf.json");
  if (fs.existsSync(confPath)) {
    const parsed = JSON.parse(fs.readFileSync(confPath, "utf8"));
    if (parsed.version) return String(parsed.version).replace(/^v/, "").trim();
  }
  const pkgPath = path.join(repoDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    if (parsed.version) return String(parsed.version).replace(/^v/, "").trim();
  }
  return "0.1.0";
}

function isAncestor(repoDir, ancestor, head = "HEAD") {
  if (!ancestor) return false;
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", ancestor, head], {
      cwd: repoDir,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function parseReleaseMarkers(repoDir, headRef = "HEAD") {
  const lines = git(repoDir, [
    "log",
    headRef,
    "--grep=^chore(release): bump version",
    "-n",
    "50",
    "--format=%H%x09%s",
  ])
    .split(/\r?\n/)
    .filter(Boolean);

  const markers = [];
  const bumpRe = /^chore\(release\): bump version to v?(\d+\.\d+\.\d+)/i;
  for (const line of lines) {
    const [sha, ...rest] = line.split("\t");
    const subject = rest.join("\t").trim();
    const m = subject.match(bumpRe);
    if (m) {
      markers.push({ sha, version: m[1], subject });
    }
  }

  // Only consider tags that actually belong to this repository's git ancestry.
  const tagLines = git(repoDir, [
    "for-each-ref",
    "--sort=-creatordate",
    "--format=%(objectname)%09%(refname:short)",
    "refs/tags",
  ])
    .split(/\r?\n/)
    .filter(Boolean);

  const tagMap = new Map();
  for (const line of tagLines) {
    const [sha, tag] = line.split("\t");
    const clean = (tag || "").replace(/^v/, "").trim();
    if (
      /^\d+\.\d+\.\d+$/.test(clean) &&
      !tagMap.has(clean) &&
      isAncestor(repoDir, sha, headRef)
    ) {
      tagMap.set(clean, sha);
    }
  }
  return { markers, tagMap };
}

function distanceToHead(repoDir, sha, headRef = "HEAD") {
  const out = git(repoDir, ["rev-list", "--count", `${sha}..${headRef}`]);
  const num = Number.parseInt(out, 10);
  return Number.isFinite(num) ? num : Number.MAX_SAFE_INTEGER;
}

function resolveRange(repoDir, targetVersion, prevTag, unreleased) {
  const { markers, tagMap } = parseReleaseMarkers(repoDir);
  const cleanPrev = prevTag.replace(/^v/, "").trim();
  const cleanTarget = targetVersion.replace(/^v/, "").trim();

  if (unreleased) {
    const candidates = [];
    for (const m of markers) {
      candidates.push({ sha: m.sha, version: m.version });
    }
    for (const [ver, sha] of tagMap.entries()) {
      candidates.push({ sha, version: ver });
    }
    candidates.sort(
      (a, b) =>
        distanceToHead(repoDir, a.sha) - distanceToHead(repoDir, b.sha),
    );
    if (candidates.length > 0) {
      return {
        baseRef: candidates[0].sha,
        baseVersion: candidates[0].version,
      };
    }
    return { baseRef: "", baseVersion: cleanTarget };
  }

  if (cleanPrev) {
    if (tagMap.has(cleanPrev)) {
      return { baseRef: tagMap.get(cleanPrev), baseVersion: cleanPrev };
    }
    const found = markers.find((m) => m.version === cleanPrev);
    if (found) {
      return { baseRef: found.sha, baseVersion: cleanPrev };
    }
  }

  const priorCandidates = [];
  for (const m of markers) {
    if (m.version !== cleanTarget) {
      priorCandidates.push({ sha: m.sha, version: m.version });
    }
  }
  for (const [ver, sha] of tagMap.entries()) {
    if (ver !== cleanTarget) {
      priorCandidates.push({ sha, version: ver });
    }
  }
  priorCandidates.sort(
    (a, b) => distanceToHead(repoDir, a.sha) - distanceToHead(repoDir, b.sha),
  );
  if (priorCandidates.length > 0) {
    return {
      baseRef: priorCandidates[0].sha,
      baseVersion: priorCandidates[0].version,
    };
  }
  return { baseRef: "", baseVersion: "" };
}

function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function normalizeScope(rawScope) {
  if (!rawScope) return "";
  const map = {
    ai: "AI",
    ui: "UI",
    db: "Database",
    ci: "CI/CD",
    deps: "Dependencies",
    "free-tier": "Free Tier",
    license: "Licensing",
    drives: "Storage & Drives",
    release: "Release",
    security: "Security",
    mobile: "Mobile",
  };
  return rawScope
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => map[s.toLowerCase()] || s)
    .join(" / ");
}

function isNoiseCommit(subject) {
  return (
    /^chore\((release|test)\):\s*bump version/i.test(subject) ||
    /^docs\(release\):\s*update RELEASE_NOTES\.md/i.test(subject) ||
    /^chore\(formatting\):/i.test(subject) ||
    /^style(\([^)]*\))?:/i.test(subject) ||
    /^\[skip ci\]/i.test(subject) ||
    /\bmerge branch\b/i.test(subject)
  );
}

function collectCommits(repoDir, baseRef, headRef = "HEAD") {
  const range = baseRef ? `${baseRef}..${headRef}` : headRef;
  const limitArgs = baseRef ? [] : ["-n", "40"];
  const raw = git(repoDir, [
    "log",
    range,
    "--no-merges",
    ...limitArgs,
    "--format=%h%x09%s",
  ]);
  const mergesRaw = git(repoDir, [
    "log",
    range,
    "--merges",
    "--format=%s",
  ]);

  const mergedPrRefs = [];
  for (const line of mergesRaw.split(/\r?\n/).filter(Boolean)) {
    const m = line.match(/^Merge pull request #(\d+)\s+from\s+(.+)$/i);
    if (m) {
      mergedPrRefs.push(`#${m[1]}`);
    }
  }

  const buckets = {
    features: [],
    fixes: [],
    security: [],
    perf: [],
    other: [],
  };
  const seen = new Set();

  for (const line of raw.split(/\r?\n/).filter(Boolean)) {
    const [sha, ...rest] = line.split("\t");
    const subject = rest.join("\t").trim();
    if (!subject || isNoiseCommit(subject)) continue;

    const cc = subject.match(
      /^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/,
    );

    let type = "other";
    let scope = "";
    let desc = subject;
    if (cc) {
      type = cc[1].toLowerCase();
      scope = normalizeScope(cc[2] || "");
      desc = cc[4].trim();
    }

    const formattedDesc = capitalize(desc.replace(/\s*\[skip ci\]\s*/gi, "").trim());
    const entryText = scope
      ? `- **${scope}:** ${formattedDesc} (\`${sha}\`)`
      : `- ${formattedDesc} (\`${sha}\`)`;

    const dedupeKey = `${type}:${scope}:${formattedDesc.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    if (
      type === "security" ||
      type === "sec" ||
      /\b(rustsec|ssrf|injection|cve|vulnerability|cookie to|security)\b/i.test(
        subject,
      )
    ) {
      buckets.security.push(entryText);
    } else if (type === "feat") {
      buckets.features.push(entryText);
    } else if (type === "fix") {
      buckets.fixes.push(entryText);
    } else if (type === "perf") {
      buckets.perf.push(entryText);
    } else {
      buckets.other.push(entryText);
    }
  }

  return { buckets, mergedPrRefs };
}

function buildSection(title, items) {
  if (!items.length) return "";
  return `### ${title}\n\n${items.join("\n")}\n`;
}

function formatChangelogSections(buckets) {
  const parts = [
    buildSection("✨ New Features", buckets.features),
    buildSection("🐛 Bug Fixes", buckets.fixes),
    buildSection("🔒 Security & Dependency Hardening", buckets.security),
    buildSection("⚡ Performance", buckets.perf),
    buildSection("🔧 Improvements & Maintenance", buckets.other),
  ].filter(Boolean);
  return parts.join("\n");
}

function buildUpdaterNotes(version, buckets) {
  const lines = [];
  const cleanLine = (line) =>
    line
      .replace(/^-\s*/, "• ")
      .replace(/\*\*/g, "")
      .replace(/\s*\(`[0-9a-f]{6,12}`\)\s*$/i, "");

  for (const item of buckets.features.slice(0, 6)) {
    lines.push(cleanLine(item));
  }
  for (const item of buckets.fixes.slice(0, 4)) {
    lines.push(cleanLine(item));
  }
  for (const item of buckets.security.slice(0, 3)) {
    lines.push(cleanLine(item));
  }
  if (!lines.length) {
    lines.push(`Vexil Search v${version} stability, security, and platform updates.`);
  }
  const header = `What's new in Vexil Search v${version}:\n`;
  let body = header + lines.join("\n");
  if (body.length > 1400) {
    body = `${body.slice(0, 1397)}...`;
  }
  return body;
}

function buildReleaseMarkdown({ version, prevVersion, buckets, mergedPrRefs }) {
  const rangeLabel = prevVersion
    ? `Changes since **v${prevVersion}**`
    : `Release Highlights`;
  const prSummary = mergedPrRefs.length
    ? ` (includes PRs ${mergedPrRefs.join(", ")})`
    : "";

  const sections = formatChangelogSections(buckets);
  const body =
    sections ||
    "### 🔧 Maintenance\n\n- Stability improvements and multi-platform build verification.\n";

  return `# Vexil Search v${version}

${rangeLabel}${prSummary} across Windows, macOS, Linux, and Android.

---

${body}
---

### 📦 Downloads & Installation

Choose the installer for your operating system from the **Assets** section below:

- **Windows**: \`Vexil.Search_${version}_x64_en-US.msi\` or \`Vexil.Search_${version}_x64-setup.exe\`
- **macOS**: \`Vexil.Search_${version}_universal.dmg\` (Apple Silicon & Intel)
- **Linux**: \`Vexil.Search_${version}_amd64.AppImage\`, \`Vexil.Search_${version}_amd64.deb\`, or \`Vexil.Search-${version}-1.x86_64.rpm\`
- **Android**: \`Vexil-Search-${version}.apk\` (Signed Release APK)

Existing desktop installations receive an automatic update prompt via \`latest.json\`.
`;
}

function buildUnreleasedMarkdown({
  baseVersion,
  upcomingBuckets,
  upcomingPrs,
  releasedVersion,
  releasedPrevVersion,
  releasedBuckets,
  releasedPrs,
}) {
  const releasedDoc = buildReleaseMarkdown({
    version: releasedVersion,
    prevVersion: releasedPrevVersion,
    buckets: releasedBuckets,
    mergedPrRefs: releasedPrs,
  });

  const upcomingCount =
    upcomingBuckets.features.length +
    upcomingBuckets.fixes.length +
    upcomingBuckets.security.length +
    upcomingBuckets.perf.length +
    upcomingBuckets.other.length;

  if (upcomingCount === 0) {
    return releasedDoc;
  }

  const upcomingSections = formatChangelogSections(upcomingBuckets);
  const prNote = upcomingPrs.length
    ? ` (PRs ${upcomingPrs.join(", ")})`
    : "";

  return `## 🚧 Upcoming Changes on \`master\` (since v${baseVersion})${prNote}

${upcomingSections}
---

${releasedDoc}`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const repoDir = path.resolve(opts.repoDir);
  const targetVersion = (opts.version || readRepoVersion(repoDir))
    .replace(/^v/, "")
    .trim();

  let markdown = "";
  let updaterNotes = "";

  if (opts.unreleased) {
    const upcomingRange = resolveRange(repoDir, targetVersion, opts.prevTag, true);
    const { buckets: upcomingBuckets, mergedPrRefs: upcomingPrs } =
      collectCommits(repoDir, upcomingRange.baseRef, "HEAD");

    const releasedVersion = upcomingRange.baseVersion || targetVersion;
    const releasedHead = upcomingRange.baseRef || "HEAD";
    const releasedRange = resolveRange(repoDir, releasedVersion, "", false);
    const { buckets: releasedBuckets, mergedPrRefs: releasedPrs } =
      collectCommits(repoDir, releasedRange.baseRef, releasedHead);

    markdown = buildUnreleasedMarkdown({
      baseVersion: releasedVersion,
      upcomingBuckets,
      upcomingPrs,
      releasedVersion,
      releasedPrevVersion: releasedRange.baseVersion,
      releasedBuckets,
      releasedPrs,
    });
    updaterNotes = buildUpdaterNotes(targetVersion, upcomingBuckets);
  } else {
    const { baseRef, baseVersion } = resolveRange(
      repoDir,
      targetVersion,
      opts.prevTag,
      false,
    );
    const { buckets, mergedPrRefs } = collectCommits(repoDir, baseRef, "HEAD");
    markdown = buildReleaseMarkdown({
      version: targetVersion,
      prevVersion: baseVersion,
      buckets,
      mergedPrRefs,
    });
    updaterNotes = buildUpdaterNotes(targetVersion, buckets);
  }

  if (opts.output) {
    fs.writeFileSync(opts.output, markdown, "utf8");
  } else {
    process.stdout.write(markdown);
  }

  if (opts.updaterOutput) {
    fs.writeFileSync(opts.updaterOutput, updaterNotes, "utf8");
  }
}

main();
