# Vexil Search v0.2.4

Changes since **v0.2.3** (includes PRs #32, #31, #30) across Windows, macOS, Linux, and Android.

---

### ✨ New Features

- **guardrails:** Harden smart rename, SHA-256 undo, FTS5 sync, and offline Ollama setup (`0706e11`)
- **AI:** Add actionable AI workflows and hybrid semantic vector search (`56213a3`)
- **AI:** Gate AI features behind active provider connection (`1256b7f`)
- **AI:** Add live AI status pill, toolbar button, Ctrl+I auto-summary, and Ask AI workspace Q&A (`b67b56a`)
- **Free Tier:** Unblock run_in_background and enable tray minimization by default (`b89c9dd`)
- **AI:** Add 1-click end-to-end auto-setup to detect, install, start ollama and download model (`79a0534`)
- **AI:** Add 1-click in-app ollama model downloader, live progress, and custom model picker (`06f0145`)
- **AI:** Add friendly 3-step setup wizard, 1-click clipboard paste, GitHub Models, and DeepSeek presets (`10b5454`)
- **AI:** Add 1-click free provider presets and lightweight local SLM chips (`e2d352a`)
- **AI:** Add mobile AI parity, desktop context menu action, and natural intent badges (`485bf55`)
- **AI:** Integrate local AI engine, RAG document Q&A, and natural query parser (`cdad615`)

### 🐛 Bug Fixes

- **AI:** Guard Windows Ollama installer URL constant with cfg(windows) (`3e63242`)
- **AI:** Stream Ollama inference responses and raise timeouts to prevent cold-load timeouts (`29fdccd`)
- **UI:** Wrap toolbar filter and action groups to prevent Show All clipping and misalignment (`ce60efd`)
- **Licensing / Storage & Drives:** Detect Windows external USB HDD/SSD bus types as removable Pro drives (`596d260`)
- **AI:** Remove unused mut parameter in download_and_install_ollama for linux clippy (`be83cc3`)

### 🔒 Security & Dependency Hardening

- **Security:** Use cross-platform path separators in metadata test (`ff05155`)
- **AI / Database:** Harden intent wiring, async offloading, store migrations, and security deps (`1dda834`)
- **AI / Licensing:** Harden SSRF, prompt injection, installer verification, and Tauri state (`4571152`)
- **Dependencies:** Update cookie to 0.18.3 resolving RUSTSEC-2026-0594 (`cee1226`)
- **Dependencies:** Update url, tokio, and rustix to resolve cargo-audit vulnerabilities (`3d26096`)

### 🔧 Improvements & Maintenance

- **CI/CD:** Ignore webpage and asset edits in builder push trigger (`8433a73`)
- **Release:** Automate release notes, version sync, and PR merge pipelines (`35d10e8`)

---

### 📦 Downloads & Installation

Choose the installer for your operating system from the **Assets** section below:

- **Windows**: `Vexil.Search_0.2.4_x64_en-US.msi` or `Vexil.Search_0.2.4_x64-setup.exe`
- **macOS**: `Vexil.Search_0.2.4_universal.dmg` (Apple Silicon & Intel)
- **Linux**: `Vexil.Search_0.2.4_amd64.AppImage`, `Vexil.Search_0.2.4_amd64.deb`, or `Vexil.Search-0.2.4-1.x86_64.rpm`
- **Android**: `Vexil-Search-0.2.4.apk` (Signed Release APK)

Existing desktop installations receive an automatic update prompt via `latest.json`.
