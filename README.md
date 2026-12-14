<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Open-source POS keyboard layout editor for the PKB-60 on Linux and Windows.</p>

**English** · [Русский](README.ru.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [简体中文](README.zh.md)

Use PKBTool to plan a programmable cash register keyboard layout offline. Assign shortcuts, text and macros across six layers, then share a JSON template with another checkout team.

[Ubuntu / Debian x64 (.deb)](https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb) · [Windows x64 · Installer](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) · [Windows x64 · Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe)

![PKBTool · English](docs/en.png)

## Quick start

**Ubuntu / Debian x64** · Install the package and open PKBTool from the app menu or run `pkbtool gui`.

```sh
curl -fL https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb -o pkbtool-amd64.deb &&
sudo apt install ./pkbtool-amd64.deb
```

**Windows x64** · [PKBTool Setup](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) / [PKBTool Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe). Windows builds are unsigned. [SHA256SUMS](https://github.com/greenpandorik/PKBTool/releases/latest/download/SHA256SUMS)

Choose a layer and a key. Record a shortcut or build it on screen. Preview template changes before applying them. Save the project as JSON.

Use the language menu in the top bar. Project labels and macros stay unchanged.

Open a **HomeCare V0.4 DAT** in Studio to edit key assignments. Export a new DAT or compare the original with another DAT or a device snapshot. [Format and limits](docs/pkb-60.md#dat-files).

## Device support

| Keys | Layers | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Experimental configuration reading. One device returned 504 assignments and F6. Check a CLI snapshot offline with `pkbtool check copy.pkb.json` or add a reference DAT as the second argument. No device writes or firmware updates.

### Can I program a PKB-60 over USB?

You can edit layouts offline. Saving a project does not remap the physical keyboard. The experimental USB HID reader creates a separate configuration snapshot for comparison or CSV export.

[PKB-60 setup and troubleshooting](docs/pkb-60.md) · [Request another model](https://github.com/greenpandorik/PKBTool/issues/new?template=device.yml)

## Build on Linux

Run these commands from the project directory with Rust and Cargo installed. Use a spare keyboard off shift.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
