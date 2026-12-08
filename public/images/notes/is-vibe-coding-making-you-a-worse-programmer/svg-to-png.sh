#!/usr/bin/env bash

DIR="${1:-.}"

find "$DIR" -type f -iname "*.svg" -print0 |
while IFS= read -r -d '' file; do
    output="${file%.*}.png"

    echo "Converting: $file -> $output"

    ffmpeg -nostdin -y -hide_banner -loglevel error \
        -i "$file" \
        -vf format=rgba \
        "$output"

    if [ $? -eq 0 ]; then
        echo "Success: $output"
    else
        echo "Failed: $file" >&2
    fi
done
