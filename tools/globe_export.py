#!/usr/bin/env python3
"""Write the delivered triangles and settled loads of settled spheres for the globe.

    python tools/globe_export.py SPHERE_FOLDER [...] --out DIR

Reads home 0's delivered records with the same reader as excitations.py and
writes DIR/<sphere>.json. tools/build_site.py --globe DIR draws from these files.
excitations.py --loads-out DIR writes the same files during the analysis.
"""
import argparse
from pathlib import Path

from excitations import export_loads, receive


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folders', nargs='+', type=Path)
    ap.add_argument('--out', type=Path, required=True)
    args = ap.parse_args()
    for folder in args.folders:
        export_loads(receive(folder)[0], folder.name, args.out)
        print(folder.name, flush=True)


if __name__ == '__main__':
    main()
