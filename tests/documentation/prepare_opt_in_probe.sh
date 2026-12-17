#!/bin/sh
# Build a disposable probe with one opt-in. Never serve it publicly.
set -eu
if [ "$#" != 4 ]; then
    echo "usage: $0 search|spec|body VERIFIED_VENV TAGGED_ENHANCER_CHECKOUT NEW_ABSOLUTE_DIRECTORY" >&2
    exit 2
fi
mode=$1
venv=$2
upstream=$3
probe=$4
case $mode in search|spec|body) ;; *) exit 2 ;; esac
case $probe in /*) ;; *) exit 2 ;; esac
root=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$root"
test -d _site/api
test ! -e _site/api/presentation.json
test "$(git -C "$upstream" rev-parse HEAD)" = 39198ef71aa15b1b237c26742cd2bcf98d1ba008
test -z "$(git -C "$upstream" status --porcelain)"
mkdir "$probe"
mkdir -p "$probe/docs" "$probe/obj/docs/enhancer-sources" "$probe/examples"
cp -R docs/guides docs/index.html docs/site-map.json "$probe/docs/"
cp -R examples/src "$probe/examples/"
cp -R _site "$probe/site"
config=docs/gnatdoc-enhance.toml
cp "$config" "$probe/$config"
cp src/opencv-features.ads src/opencv-features-correspondences.ads \
   src/opencv-features-matching.ads src/opencv-features-orb.ads "$probe/obj/docs/enhancer-sources/"
if [ "$mode" = search ]; then
    printf '\n[search]\nschema_version = 1\nmode = "documentation"\n' >> "$probe/$config"
else
    schema=1
    scope=public-specifications
    if [ "$mode" = body ]; then
        schema=2
        scope=public-specifications-and-bodies
        cp src/opencv-features.adb src/opencv-features-correspondences.adb \
           src/opencv-features-matching.adb src/opencv-features-orb.adb "$probe/obj/docs/enhancer-sources/"
    fi
    pin=$(
        "$venv/bin/python" "$upstream/scripts/pin_source_view.py" \
            --source-root "$probe" --config "$config" --site "$probe/site" \
            --output "$probe/docs/native.json" --schema-version "$schema"
    )
    printf '\n[source_view]\nschema_version = %s\nmode = "%s"\nnative_manifest = "docs/native.json"\n%s\n' \
        "$schema" "$scope" "$pin" >> "$probe/$config"
fi
for operation in enhance verify; do
    "$venv/bin/gnatdoc-enhancer" "$operation" --source-root "$probe" \
        --config "$config" --site "$probe/site" > "$probe/$operation.json"
done
printf '%s\n' "$probe/site"