<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Layout editor for programmable keyboards on Linux.</p>

**English** · [Русский](README.ru.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [简体中文](README.zh.md)

![PKBTool · English](docs/en.png)

## Quick start

Open [Studio](web/index.html) locally after extracting the [source archive](https://github.com/greenpandorik/PKBTool/archive/refs/heads/main.zip). No keyboard required.

Choose a layer and a key. Record a shortcut or build it on screen. Preview template changes before applying them. Save the project as JSON.

Use the language menu in the top bar. Project labels and macros stay unchanged.

## Device support

| Keys | Layers | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Experimental configuration reading. Not yet tested on hardware. No device writes or firmware updates.

## Build on Linux

Run these commands from the project directory with Rust and Cargo installed. Use a spare keyboard off shift.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
