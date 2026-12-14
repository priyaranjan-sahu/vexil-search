<div align="center">
  
# 🔮 Vexil Search

**The Search Engine for Your Local Brain.**

[![Release](https://img.shields.io/github/v/release/priyaranjan-sahu/vexil-search?label=latest%20release&style=for-the-badge&color=6366f1)](https://github.com/priyaranjan-sahu/vexil-search/releases)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20Android-a855f7?style=for-the-badge)](https://github.com/priyaranjan-sahu/vexil-search/releases)
[![Engine](https://img.shields.io/badge/engine-Rust%20%2B%20Tauri%202-ec4899?style=for-the-badge)](https://github.com/priyaranjan-sahu/vexil-search)

<br/>

Vexil is an ultra-fast, privacy-first desktop and mobile application built with Rust and Tauri 2. It indexes local files with SQLite FTS5 and Live Radar, and unlocks optional local Ollama or BYOK AI Search, RAG Q&A, and actionable file workflows whenever you connect an AI provider.

[**Visit the Website**](https://priyaranjan-sahu.github.io/vexil-search/) • [**Download Latest Release**](https://github.com/priyaranjan-sahu/vexil-search/releases/latest) • [**Release Notes**](./RELEASE_NOTES.md)

<br/>
</div>

---

### ⚡ Engineered for Performance
Vexil's core indexing, NTFS MFT scanner, duplicate finder, and search engine run natively in **Rust**. Heavy work stays off the UI thread while SQLite WAL + trigram FTS5 deliver instant partial and regex search results across large local libraries.

### 🔒 Privacy First — Offline by Default
All file indexing, Quick Look previews, Trash retention, and local SQLite vector embeddings stay on your device. AI features stay completely dormant until you link a local engine (Ollama / LM Studio) or choose a cloud provider preset.

### 🧠 Hybrid AI Search & Actionable Workflows
Connect an AI engine to unlock meaning-based **AI Search** (`file_embeddings` + RRF hybrid ranking), File Summarization & Workspace Q&A, **Smart Rename** with 1-click undo, **Structured CSV Extraction**, **Document Version Compare**, and **Storage Cleanup Advisor**.

<br/>

---

## 📥 Installation

Vexil is compiled and signed automatically via our GitHub Actions CI/CD pipeline:

1. Open our [Latest Release](https://github.com/priyaranjan-sahu/vexil-search/releases/latest).
2. Download the installer for your platform from **Assets**:
   - **Windows:** `.msi` (Installer) or `_x64-setup.exe` (NSIS Setup)
   - **macOS:** `_universal.dmg` (Apple Silicon & Intel)
   - **Linux:** `.AppImage`, `.deb`, or `.rpm`
   - **Android:** Signed `.apk` release build
3. Desktop builds automatically notify you of new releases via signed updater bundles (`latest.json`).

---

## 🏗️ CI/CD Architecture (For AI Agents / Maintainers)

> [!IMPORTANT]
> **Source Code Does Not Belong Here!**

This public repository (`vexil-search`) acts **exclusively** as a public mirror for the GitHub Pages site, public documentation, release notes, and the automated GitHub Actions release pipeline.

To build and publish cross-platform binaries safely while keeping application source private, `.github/workflows/builder.yml` checks out `priyaranjan-sahu/vexil` using `PRIVATE_REPO_TOKEN`, runs quality gates, signs installers and APKs, generates dynamic `RELEASE_NOTES.md` and `latest.json` metadata, and publishes releases here.

**Rules:**
1. Never push or copy source code (`src`, `src-tauri`, etc.) to this public repository (`no-source-guard.yml` enforces this allowlist).
2. The private repository (`vexil`) is the sole source of truth for the codebase.
3. Run `.github/workflows/builder.yml` with `release=true` on this repository to cut a new public release.
