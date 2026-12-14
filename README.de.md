<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Open-Source-Editor für die programmierbare Kassentastatur PKB-60 unter Linux und Windows.</p>

[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md) · **Deutsch** · [简体中文](README.zh.md)

Mit PKBTool lassen sich Tastenkürzel, Texte und Makros auf sechs Ebenen offline planen. Die JSON-Vorlage kann im Team weitergegeben werden.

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

Eine **HomeCare-V0.4-DAT** in Studio öffnen, bearbeiten und als Kopie exportieren. Das Original mit einer DAT-Datei oder einem Gerätestand vergleichen. [Einschränkungen](docs/pkb-60.md#dat-files).

## Geräteunterstützung

| Tasten | Ebenen | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Konfiguration experimentell auslesbar. Der Hardwaretest steht noch aus. Schreiben und Firmware-Updates sind deaktiviert.

### Kann ich die PKB-60 über USB programmieren?

Das Speichern eines Projekts ändert die physische Tastatur nicht. Die experimentelle USB-HID-Lesefunktion erstellt einen separaten Konfigurationsstand zum Vergleichen oder für den CSV-Export.

[PKB-60-Anleitung auf Englisch](docs/pkb-60.md)

## Unter Linux bauen

Rust und Cargo installieren und die Befehle im Projektordner ausführen. Für Tests eine Ersatztastatur außerhalb der Schicht verwenden.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
