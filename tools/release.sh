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
  for sphere in "$root"/spindle/L"$level"-*; do
    "$py" -B tools/excitations.py "$sphere" --law spindle --out records/spindle \
      --loom-root "$root/loom" --workers "${WORKERS:-1}"
  done
  for sphere in "$root"/loom/L"$level"-*; do
    "$py" -B tools/excitations.py "$sphere" --law loom --clock-only --out records/loom
  done
done
