<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Editor für programmierbare Tastaturen unter Linux und Windows.</p>

[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md) · **Deutsch** · [简体中文](README.zh.md)

[Ubuntu / Debian x64 (.deb)](https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb) · [Windows x64 · Installer](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) · [Windows x64 · Ohne Installation](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe)

![PKBTool · Deutsch](docs/de.png)

## Schnellstart

**Ubuntu / Debian x64** · Paket installieren und PKBTool im Anwendungsmenü öffnen oder starten mit `pkbtool gui`.

```sh
curl -fL https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb -o pkbtool-amd64.deb &&
sudo apt install ./pkbtool-amd64.deb
```

**Windows x64** · [PKBTool Setup](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) / [PKBTool Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe). Die Windows-Dateien sind nicht digital signiert. [SHA256SUMS](https://github.com/greenpandorik/PKBTool/releases/latest/download/SHA256SUMS)

Ebene und Taste auswählen. Kürzel aufnehmen oder am Bildschirm zusammenstellen. Vor dem Anwenden einer Vorlage die Änderungen prüfen. Projekt als JSON speichern.

Die Sprache lässt sich oben ändern. Beschriftungen und Makros bleiben erhalten.

## Geräteunterstützung

| Tasten | Ebenen | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Konfiguration experimentell auslesbar. Der Hardwaretest steht noch aus. Schreiben und Firmware-Updates sind deaktiviert.

## Unter Linux bauen

Rust und Cargo installieren und die Befehle im Projektordner ausführen. Für Tests eine Ersatztastatur außerhalb der Schicht verwenden.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
