#!/bin/sh
set -eu

target="${1:-}"

if [ "$target" != "chrome" ] && [ "$target" != "firefox" ]; then
  echo "Usage: sh scripts/build.sh chrome|firefox" >&2
  exit 1
fi

out_dir="dist/$target"
mkdir -p "$out_dir"

cp "manifests/$target/manifest.json" "$out_dir/manifest.json"
cp src/background.js "$out_dir/background.js"
cp src/content-bridge.js "$out_dir/content-bridge.js"
cp src/page-script.js "$out_dir/page-script.js"

echo "Built $out_dir"
