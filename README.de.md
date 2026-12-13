<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Editor für programmierbare Tastaturen unter Linux.</p>

[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md) · **Deutsch** · [简体中文](README.zh.md)

![PKBTool · Deutsch](docs/de.png)

## Schnellstart

[Quellcode](https://github.com/greenpandorik/PKBTool/archive/refs/heads/main.zip) entpacken und [web/index.html](web/index.html) im Browser öffnen. Eine Tastatur muss nicht angeschlossen sein.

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
