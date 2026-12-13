<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Editor de teclados programables para Linux.</p>

[English](README.md) · [Русский](README.ru.md) · **Español** · [Deutsch](README.de.md) · [简体中文](README.zh.md)

![PKBTool · Español](docs/es.png)

## Inicio rápido

Extrae el [código fuente](https://github.com/greenpandorik/PKBTool/archive/refs/heads/main.zip) y abre [web/index.html](web/index.html) en el navegador. No hace falta conectar un teclado.

Elige una capa y una tecla. Graba un atajo o créalo en pantalla. Revisa los cambios antes de aplicar una plantilla. Guarda el proyecto en JSON.

Cambia el idioma en la barra superior. Se conservan las etiquetas y macros del proyecto.

## Dispositivos compatibles

| Teclas | Capas | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Lectura de configuración experimental, pendiente de pruebas físicas. No se puede escribir en el dispositivo ni actualizar el firmware.

## Compilación en Linux

Instala Rust y Cargo. Ejecuta los comandos en la carpeta del proyecto. Usa un teclado de repuesto fuera de turno.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
