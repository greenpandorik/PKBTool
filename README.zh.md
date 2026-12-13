<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">适用于 Linux 和 Windows 的可编程键盘布局编辑器。</p>

[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **简体中文**

[Ubuntu / Debian x64 (.deb)](https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb) · [Windows x64 · 安装程序](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) · [Windows x64 · 便携版](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe)

![PKBTool · 简体中文](docs/zh.png)

## 快速开始

**Ubuntu / Debian x64** · 安装后在应用菜单打开 PKBTool，或运行 `pkbtool gui`.

```sh
curl -fL https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb -o pkbtool-amd64.deb &&
sudo apt install ./pkbtool-amd64.deb
```

**Windows x64** · [PKBTool Setup](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) / [PKBTool Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe). Windows 版本未进行数字签名。 [SHA256SUMS](https://github.com/greenpandorik/PKBTool/releases/latest/download/SHA256SUMS)

选择图层和按键，录制快捷键或在屏幕上选择组合键。应用模板前可预览更改。项目可保存为 JSON 文件。

在顶部菜单中切换语言，项目标签和宏将保持不变。

## 设备支持

| 按键 | 图层 | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

读取配置功能仍处于实验阶段，尚未经过实机验证。暂不支持写入配置或更新固件。

## 在 Linux 上构建

安装 Rust 和 Cargo，在项目目录中运行以下命令。请在非营业时间使用备用键盘测试。

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
