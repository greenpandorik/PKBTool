<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">适用于 Linux 的可编程键盘布局编辑器。</p>

[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **简体中文**

![PKBTool · 简体中文](docs/zh.png)

## 快速开始

解压[源代码](https://github.com/greenpandorik/PKBTool/archive/refs/heads/main.zip)，在浏览器中打开 [web/index.html](web/index.html)。使用编辑器无需连接键盘。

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
