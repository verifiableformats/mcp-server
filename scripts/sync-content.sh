#!/bin/sh
# Copies what the server gives agents from a checkout of the vpf repository.
# Usage: scripts/sync-content.sh path/to/vpf
set -eu
source="${1:?give the path to a checkout of the vpf repository}"
root="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$root/content"
mkdir -p "$root/content"
cp "$source/skills/vpf-plans/SKILL.md" "$root/content/guide.md"
cp "$source/skills/vpf-plans/references/format.md" "$root/content/format.md"
cp "$source/schema/vpf-1.1.schema.json" "$root/content/vpf-1.1.schema.json"
cp -R "$source/examples" "$root/content/examples"
commit="$(git -C "$source" rev-parse HEAD)"
printf 'These files are copied from https://github.com/verifiableplanformat/vpf at commit %s.\nRun scripts/sync-content.sh to copy them again.\n' "$commit" > "$root/content/SOURCE.md"
