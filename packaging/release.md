PKBTool Studio for Ubuntu, Debian and Windows x64. The editor runs in your default browser. It works offline and does not need a connected keyboard.

## PKB-60 read fix

Different F4 or F9 replies no longer abort the session. After F6, PKBTool preserves all reports and displays each distinct settings block. A multiple-settings snapshot is diagnostic only. The CLI saves the JSON and exits with an error so automated checks cannot mistake it for a verified backup. Share only the console summary, never the raw snapshot.

- **Ubuntu / Debian** — download `pkbtool-amd64.deb` and install with `sudo apt install ./pkbtool-amd64.deb`. Launch PKBTool from the application menu or run `pkbtool gui`.
- **Windows x64** — run `PKBTool-Setup-x64.exe` for a per-user installation or double-click `PKBTool-Portable-x64.exe` to run without installing. Windows builds are unsigned.
- **Verification** — SHA256SUMS contains the checksums for all three downloads.

PKB-60 configuration reading is experimental and has not been verified on physical hardware. Use a spare device off shift. Device writes and firmware updates are disabled.
