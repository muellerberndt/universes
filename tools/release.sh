#!/bin/sh
# Run the frozen checks on a settled release, one level at a time.
#   PYTHON=/path/to/theory/.venv/bin/python WORKERS=32 tools/release.sh RELEASE_DIR 0 1 2 3
# RELEASE_DIR holds spindle/L<level>-<seed>/ and loom/L<level>-<seed>/.
# Checks A, B and D run on the Spindle records and confirm byte identity with
# Loom's field records. Check C runs on both. WORKERS > 1 needs Linux (fork).
set -eu
root=$1; shift
py=${PYTHON:-python}
for level in "$@"; do
  # One process per level reuses the mesh modes for all seeds.
  "$py" -B tools/excitations.py "$root"/spindle/L"$level"-* --law spindle --out records/spindle \
    --loom-root "$root/loom" --workers "${WORKERS:-1}"
  "$py" -B tools/excitations.py "$root"/loom/L"$level"-* --law loom --clock-only --out records/loom
done
