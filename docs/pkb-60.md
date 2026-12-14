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

**Device → Read** requests a configuration snapshot. One physical device returned 504 unique records, one F4, three different F9 reports and F6. The meaning of the separate F9 reports remains unverified. Do not press keys, swipe cards or unplug the device during the operation. Keep snapshots private.

| File | Purpose |
| --- | --- |
| `*.pkb-layout.json` | Editable layout, labels, colors and macros for Studio |
| `*.pkb.json` | Device responses and settings for the snapshot viewer |
| `*.csv` | Table export for analysis |

## DAT files

Open an ASCII HomeCare V0.4 DAT in Studio. The supported variant has 84 IDs per layer, six layers, three card records and a keyboard settings block. The 60 positions are inferred. Check the DAT ID before editing. Unknown codes remain numeric. Export DAT keeps unedited rows, settings and the original header, including its filename. Use the original-copy option before handing off an edited file. Text, pauses and unsupported key combinations block DAT export. Save a JSON project for colors and labels. Treat it as private because it embeds the original DAT.

Compare uses the unedited DAT as the reference and checks key assignments only. Select another DAT, a saved snapshot or the current device read. Select a difference to locate its layer and key. Records outside the grid are listed separately. Missing records never count as matches.

Snapshot comparison assumes F0 payload bytes are DAT codes. For exactly 84 IDs numbered 1–84 across layers 1–6 the editor matches equal IDs by default. Otherwise it adds one to the F0 ID. Alternative mappings use equal IDs or row-major positions 0–59. Neither the mapping nor the encoding has been verified on hardware. Do not treat this comparison as device validation.

Complete USB reads are backed up automatically under `~/.local/share/pkbtool/backups/` on Linux or `%LOCALAPPDATA%/PKBTool/backups/` on Windows. Saved bytes are read back and verified. Backups remain local until manually removed. Incomplete captures do not qualify as backups. Restore and device writing are unavailable.

Different F4 or F9 replies produce a diagnostic `multiple-settings` snapshot after F6. The arrays `keyboard_variants` and `reader_variants` retain distinct values in first-seen order. A corresponding scalar field is null unless exactly one value exists. The original reports retain all repetitions. Conflicting F0 assignments still abort the session.

[Request support for another keyboard](https://github.com/greenpandorik/PKBTool/issues/new?template=device.yml)

## Offline check

Use `pkbtool check copy.pkb.json [reference.dat]` with the original, unformatted CLI output from 0.3.4 or 0.3.5. Replay checks canonical serialization against the reports. Optional comparison covers only the key section of HomeCare V0.4. Differences return a nonzero exit code. This check does not verify authenticity, certify a backup or contact a device.
