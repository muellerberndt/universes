"""Optional native replay adapter. The other stages need only compact files."""

import argparse
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

import location as loc


def save(path, packet):
    """Publish a complete, read-only-by-convention artifact without replacing an older one."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    data = loc.encode(packet) + b"\n"
    if path.exists():
        loc.require(path.read_bytes() == data, "existing artifact differs")
    else:
        with NamedTemporaryFile(dir=path.parent) as tmp:
            tmp.write(data)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.link(tmp.name, path)
    print(path, packet["sha256"], packet["value"]["status"], flush=True)


def extract(key, src, manifest_dir, dest, workers=4, block=32, scratch=None):
    import native

    listings = native.manifests(manifest_dir)
    info = native.opening(key, src, listings)
    reader = loc.Localized(info)
    meta = native.feed(
        key,
        src,
        listings,
        reader.observe,
        workers=workers,
        block=block,
        scratch=scratch,
    )
    save(Path(dest) / (key + ".json"), reader.finish(meta))


def load(path):
    value = json.loads(path.read_bytes())
    loc.checked(value)
    return value


def files(base, levels):
    return {
        k: load(base / (k + ".json"))
        for k in loc.expected_keys(levels)
        if (base / (k + ".json")).is_file()
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    tasks = ap.add_subparsers(required=True, dest="job")
    f = tasks.add_parser("extract")
    f.add_argument("source", type=Path)
    f.add_argument("verified", type=Path)
    f.add_argument("output", type=Path)
    f.add_argument("--workers", type=int, default=4)
    f.add_argument("--block", type=int, default=32)
    f.add_argument("--scratch", type=Path)
    g = f.add_mutually_exclusive_group(required=True)
    g.add_argument("--key", choices=loc.expected_keys((3, 4, 5, 6)))
    g.add_argument("--levels", type=int, nargs="+", choices=(3, 4, 5, 6))
    for command in ("train", "power", "score"):
        x = tasks.add_parser(command)
        x.add_argument("directory", type=Path)
        if command != "train":
            x.add_argument("training", type=Path)
        if command == "score":
            x.add_argument("power", type=Path)
        x.add_argument("output", type=Path)
    args = ap.parse_args()
    if args.job == "extract":
        for key in [args.key] if args.key else loc.expected_keys(args.levels):
            extract(
                key,
                args.source,
                args.verified,
                args.output,
                args.workers,
                args.block,
                args.scratch,
            )
    elif args.job == "train":
        save(args.output, loc.train(files(args.directory, (3, 4, 5))))
    else:
        train = load(args.training)
        held = files(args.directory, (6,))
        if args.job == "power":
            save(args.output, loc.power(held, train))
        else:
            save(args.output, loc.score(held, train, load(args.power)))


if __name__ == "__main__":
    main()
