# Web Android Emulator (Redroid + ws-scrcpy)

A browser-accessible Android emulator capable of running APKs (including ARM apps like VidMate) with persistent internal storage (`/data` and `/sdcard/Download`).

## Features
- **Live Browser Streaming:** Interact with Android 13 directly from your browser via `ws-scrcpy`.
- **APK Uploader & Installer:** Upload any `.apk` file from the web UI and install it via ADB.
- **Persistent Internal Storage:** Mounts `./android_data` to `/data` so installed apps, login sessions, and downloaded media survive container restarts.
- **Media Storage Browser:** Automatically lists files saved inside `/sdcard/Download` (including subfolders) for one-click download to your computer or phone.

## Prerequisites (Linux Host)
1. Ubuntu 22.04 / 24.04 (or similar Linux distro with KVM/binder support)
2. Docker & Docker Compose
3. Node.js (v18+) and `adb`:
   ```bash
   sudo apt update && sudo apt install -y linux-modules-extra-$(uname -r) android-tools-adb nodejs npm
   sudo modprobe binder_linux devices="binder,hwbinder,vndbinder"
   sudo modprobe ashmem_linux
   ```

## Quick Start
1. **Start the Android VM and Web Streamer:**
   ```bash
   docker-compose up -d
   ```
2. **Install Node.js dependencies & start the control server:**
   ```bash
   npm install
   npm start
   ```
3. **Open in Browser:**
   Visit `http://localhost:3000` (or `http://<your-server-ip>:3000`).
