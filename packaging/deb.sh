#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml)
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
mkdir -p "$root/DEBIAN" dist
install -Dm755 target/x86_64-unknown-linux-musl/release/pkbtool "$root/usr/bin/pkbtool"
install -Dm644 packaging/pkbtool.desktop "$root/usr/share/applications/pkbtool.desktop"
install -Dm644 docs/logo.svg "$root/usr/share/icons/hicolor/scalable/apps/pkbtool.svg"
install -Dm644 LICENSE "$root/usr/share/doc/pkbtool/copyright"
cat Inter-OFL.txt >> "$root/usr/share/doc/pkbtool/copyright"
cat > "$root/DEBIAN/control" <<META
Package: pkbtool
Version: $version
Section: utils
Priority: optional
Architecture: amd64
Maintainer: greenpandorik <61934932+greenpandorik@users.noreply.github.com>
Homepage: https://github.com/greenpandorik/PKBTool
Installed-Size: $(du -sk "$root/usr" | cut -f1)
Recommends: xdg-utils
Description: Programmable keyboard layout editor
 Edit layouts locally in a browser and inspect PKB-60 devices.
 Experimental configuration reading only. No firmware writes.
META
chmod 755 "$root" "$root/DEBIAN"
dpkg-deb --root-owner-group -Zxz --build "$root" dist/pkbtool-amd64.deb
