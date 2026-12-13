# PKB-60 programmable POS keyboard on Ubuntu and Windows

PKBTool is a local Rust application for preparing point-of-sale keyboard layouts. The editor models 60 keys in five rows, twelve columns and six layers. You can use it without a device or internet connection after installation.

[Download for Linux or Windows](https://github.com/greenpandorik/PKBTool/releases/latest) · [Русская инструкция](guide.ru.md)

## Create a checkout keyboard template

1. Open Studio and choose **Templates**. Preview the changes before replacing the current project.
2. Select a layer and a key. For example, choose **Discount** at C5 in the English main register template.
3. Click **Record**, press your POS shortcut and confirm. If the browser intercepts the shortcut, select it manually. Use **Text** for a fixed string or **Macro** for a sequence.
4. Save the project as `*.pkb-layout.json`. Use **Open** on another computer to continue editing.

The sample shortcuts are illustrative. Verify each against your POS application. Saving a project does not change the keyboard or install a system-wide key remapper.

## Identify a PKB-60 USB HID interface

Use a spare test keyboard off shift. On Ubuntu or Debian run these commands after installing the amd64 package.

```sh
pkbtool list
pkbtool inspect
```

On Windows, open PowerShell in the folder containing the portable executable.

```powershell
.\PKBTool-Portable-x64.exe list
.\PKBTool-Portable-x64.exe inspect
```

The expected USB IDs are VID `0483` and PID `5017`. The ID alone does not establish compatibility. The driver also checks input and output report sizes. If several interfaces match, select one explicitly. If none match, check the exact model and revision before proceeding. On Linux, check permissions for the selected hidraw device. Run the GUI as a regular user.

## What does Read do?

**Device → Read** requests a configuration snapshot. This experimental exchange has not yet been verified on physical hardware. Do not press keys, swipe cards or unplug the device during the operation. Keep snapshots private.

| File | Purpose |
| --- | --- |
| `*.pkb-layout.json` | Editable layout, labels, colors and macros for Studio |
| `*.pkb.json` | Device responses and settings for the snapshot viewer |
| `*.csv` | Table export for analysis |

Snapshot IDs have not yet been mapped to physical key positions. A snapshot cannot be restored or imported as a Studio layout. PKBTool does not read or flash firmware, write the keymap to the device or import vendor DAT files.

[Request support for another keyboard](https://github.com/greenpandorik/PKBTool/issues/new?template=device.yml)
