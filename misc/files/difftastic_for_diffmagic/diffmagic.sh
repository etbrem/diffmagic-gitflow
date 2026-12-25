#!/bin/bash

# Get the directory where this script is located
BASE_PATH="$(cd "$(dirname "$0")" && pwd)"

# Files directory for this run: argument, then environment, then legacy layout.
FILES_ROOT="${1:-${DIFFMAGIC_FILES_DIR:-${FILES_DIR:-$BASE_PATH/Files}}}"
DIFFT_BIN="$BASE_PATH/target/release/difft"
export DIFFMAGIC_FILES_DIR="$FILES_ROOT"

echo "▶ Running diffmagic($DIFFT_BIN) - Processing files individually (Files: $FILES_ROOT)"

# Clear or create result file
> "$FILES_ROOT/result.txt"

# Find all Java files in lhs directory and process them one by one (sorted for consistent ordering)
find "$FILES_ROOT/lhs" -name "*.java" -type f | sort | while read -r lhs_file; do
    # Get the relative path from lhs directory
    rel_path="${lhs_file#$FILES_ROOT/lhs/}"
    rhs_file="$FILES_ROOT/rhs/$rel_path"

    # Check if corresponding rhs file exists
    if [ -f "$rhs_file" ]; then
        echo "Processing: $rel_path"
        "$DIFFT_BIN" --width 200 "$lhs_file" "$rhs_file" >> "$FILES_ROOT/result.txt" 2>&1
        echo -e "\n==========================================\n" >> "$FILES_ROOT/result.txt"
    fi
done

echo "✅ Saved to $FILES_ROOT/result.txt"
