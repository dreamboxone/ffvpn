#!/bin/sh
set -eu

sdk=$(realpath "${1:?OpenWrt ipq40xx SDK directory required}")
out=$(realpath -m "${2:?Release directory required}")
root=$(realpath "$(dirname "$0")/..")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cd "$root"
repo=$(python3 -c 'import json; print(json.load(open("UPSTREAM.json"))["warp_engine"]["repository"])')
revision=$(python3 -c 'import json; print(json.load(open("UPSTREAM.json"))["warp_engine"]["commit"])')
git init -q "$work/source"
git -C "$work/source" fetch -q --depth=1 "$repo" "$revision"
git -C "$work/source" checkout -q --detach FETCH_HEAD
test "$(git -C "$work/source" rev-parse HEAD)" = "$revision"
version=$(sed -n 's/^version = "\([^"]*\)"/\1/p' "$work/source/aether/Cargo.toml")
test -n "$version"
name="aether-$version-openwrt-arm_cortex-a7_neon-vfpv4"
bundle="$work/$name"

sh build/aether-armv7.sh "$work/source" "$sdk" "$bundle"
cp licenses/arman-vpn-client.GPL-3.0 "$bundle/LICENSES/GCC-GPL-3.0.txt"

license() {
    path="$bundle/LICENSES/$1"
    curl --fail --silent --show-error --location --retry 3 "$2" -o "$path"
    printf '%s  %s\n' "$3" "$path" | sha256sum --check
}

license musl-COPYRIGHT.txt https://raw.githubusercontent.com/ifduyue/musl/v1.2.5/COPYRIGHT f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af
license GCC-COPYING.RUNTIME.txt https://raw.githubusercontent.com/gcc-mirror/gcc/releases/gcc-14.3.0/COPYING.RUNTIME 9d6b43ce4d8de0c878bf16b54d8e7a10d9bd42b75178153e3af6a815bdc90f74
license LLVM-LICENSE.txt https://llvm.org/LICENSE.txt 8d85c1057d742e597985c7d4e6320b015a9139385cff4cbae06ffc0ebe89afee
cp build/aether-armv7.sh "$bundle/build-aether-armv7.sh"
cat >"$bundle/README.txt" <<EOF
Aether $version for OpenWrt ARMv7 Cortex-A7 (Google WiFi).
$repo/tree/$revision

Place the executable aether beside ffvpn-core and refresh the LuCI Settings tab.
See LICENSES for the engine and its dependencies.
EOF
mkdir -p "$out"
tar -czf "$out/$name.tar.gz" -C "$work" "$name"
