<h1 align="center"><img src="docs/logo.svg" width="38" alt=""> PKBTool</h1>
<p align="center">Редактор раскладок программируемой кассовой клавиатуры PKB-60 для Linux и Windows.</p>

[English](README.md) · **Русский** · [Español](README.es.md) · [Deutsch](README.de.md) · [简体中文](README.zh.md)

В PKBTool можно подготовить раскладку для кассы без подключения клавиатуры. Назначьте сочетания клавиш, текст и макросы на шести слоях и передайте шаблон JSON коллегам.

[Ubuntu / Debian x64 (.deb)](https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb) · [Windows x64 · Установщик](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) · [Windows x64 · Без установки](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe)

![PKBTool · Русский](docs/ru.png)

## Быстрый старт

**Ubuntu / Debian x64** · Установите пакет и откройте PKBTool через меню приложений или командой `pkbtool gui`.

```sh
curl -fL https://github.com/greenpandorik/PKBTool/releases/latest/download/pkbtool-amd64.deb -o pkbtool-amd64.deb &&
sudo apt install ./pkbtool-amd64.deb
```

**Windows x64** · [PKBTool Setup](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Setup-x64.exe) / [PKBTool Portable](https://github.com/greenpandorik/PKBTool/releases/latest/download/PKBTool-Portable-x64.exe). Сборки Windows без цифровой подписи. [SHA256SUMS](https://github.com/greenpandorik/PKBTool/releases/latest/download/SHA256SUMS)

Выберите слой и клавишу. Запишите сочетание или соберите его на экране. Перед применением шаблона можно посмотреть изменения. Сохраните проект в JSON.

Язык меняется на верхней панели. Подписи и макросы проекта сохраняются.

В «Студии» откройте **DAT HomeCare V0.4**. Можно изменить назначения, выгрузить новый DAT или сравнить оригинал с другим DAT или снимком. [Сравнение и резервные копии](docs/guide.ru.md#файлы-dat).

## Поддержка устройств

| Клавиши | Слои | USB ID |
| --- | --- | --- |
| PKB-60 · 5 × 12 | 6 | `0483:5017` |

Чтение настроек экспериментальное. Проверка на оборудовании ещё впереди. Запись настроек и обновление прошивки недоступны.

### Можно ли запрограммировать PKB-60 через USB?

Редактор сохраняет проект на компьютере. Назначения на самой клавиатуре остаются прежними. Экспериментальное чтение через USB HID создаёт отдельный снимок конфигурации для сравнения или экспорта в CSV.

[Настройка PKB-60 в Ubuntu и Windows](docs/guide.ru.md) · [Предложить другую модель](https://github.com/greenpandorik/PKBTool/issues/new?template=device.yml)

## Сборка в Linux

Установите Rust и Cargo. Выполните команды в папке проекта. Для испытаний используйте запасную клавиатуру вне смены. [Инструкция](docs/guide.ru.md).

```sh
cargo test --locked
cargo run --locked -- gui
```

[MIT](LICENSE) · [Inter — SIL OFL 1.1](Inter-OFL.txt)
