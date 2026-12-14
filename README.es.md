<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Editor de código abierto para el teclado programable de punto de venta PKB-60 en Linux y Windows.</p>

[English](README.md) · [Русский](README.ru.md) · **Español** · [Deutsch](README.de.md) · [简体中文](README.zh.md)

Prepara la distribución del teclado de caja sin conectarlo. Asigna atajos, texto y macros en seis capas y comparte la plantilla JSON con tu equipo.

[Ubuntu / Debian x64 (.deb)](https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb) · [Windows x64 · Instalador](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) · [Windows x64 · Sin instalación](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe)

![PKBTool · Español](docs/es.png)

## Inicio rápido

**Ubuntu / Debian x64** · Instala el paquete y abre PKBTool desde el menú o ejecuta `pkbtool gui`.

```sh
curl -fL https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb -o pkbtool-amd64.deb &&
sudo apt install ./pkbtool-amd64.deb
```

**Windows x64** · [PKBTool Setup](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) / [PKBTool Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe). Los archivos de Windows no tienen firma digital. [SHA256SUMS](https://github.com/greenpandorik/PKBTool/releases/latest/download/SHA256SUMS)

Elige una capa y una tecla. Graba un atajo o créalo en pantalla. Revisa los cambios antes de aplicar una plantilla. Guarda el proyecto en JSON.

Cambia el idioma en la barra superior. Se conservan las etiquetas y macros del proyecto.

Abre un **DAT HomeCare V0.4** en Estudio. Edita y exporta una copia o compara el original con otro DAT o una captura. [Límites](docs/pkb-60.md#dat-files).

## Dispositivos compatibles

| Teclas | Capas | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Lectura de configuración experimental, pendiente de pruebas físicas. No se puede escribir en el dispositivo ni actualizar el firmware.

### ¿Puedo programar el PKB-60 por USB?

Guardar el proyecto no modifica el teclado físico. La lectura experimental por USB HID genera una captura independiente para comparar configuraciones o exportar datos a CSV.

[Guía del PKB-60 en inglés](docs/pkb-60.md)

## Compilación en Linux

Instala Rust y Cargo. Ejecuta los comandos en la carpeta del proyecto. Usa un teclado de repuesto fuera de turno.

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
