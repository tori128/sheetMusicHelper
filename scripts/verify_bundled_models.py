from __future__ import annotations

import argparse
import hashlib
import json
from collections.abc import Callable
from functools import partial
from pathlib import Path
from typing import BinaryIO
from zipfile import ZipFile

MANIFEST = Path(__file__).resolve().parents[1] / "src/earcopy_service/dettato-models.json"
BEAT_MODEL = (
    81_058_141,
    "8c328b45f59d8dd3dff219253ff6a8d6482be57d0133a29140e2febbf8eb8331",
)

ModelFiles = dict[str, tuple[int, Callable[[], BinaryIO]]]


def expected_models() -> dict[str, tuple[int, str]]:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    return {
        "beat-this/final0.ckpt": BEAT_MODEL,
        **{
            f"dettato/{item['path']}": (item["sizeBytes"], item["sha256"])
            for item in manifest["files"]
        },
    }


def verify_models(files: ModelFiles) -> None:
    expected = expected_models()
    missing = expected.keys() - files.keys()
    unexpected = files.keys() - expected.keys()
    if missing or unexpected:
        raise ValueError(
            f"Bundled models differ from manifest. Missing: {sorted(missing)}. "
            f"Unexpected: {sorted(unexpected)}."
        )
    for name, (expected_size, expected_hash) in expected.items():
        size, open_file = files[name]
        if size != expected_size:
            raise ValueError(f"Bundled model size does not match: {name}")
        with open_file() as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != expected_hash:
            raise ValueError(f"Bundled model SHA-256 does not match: {name}")


def verify_directory(models: Path) -> None:
    verify_models({
        path.relative_to(models).as_posix(): (path.stat().st_size, partial(path.open, "rb"))
        for path in models.rglob("*")
        if path.is_file()
    })


def verify_archive(archive: Path, portable_name: str) -> None:
    prefix = f"{portable_name}/resources/models/"
    with ZipFile(archive) as package:
        files = {}
        for entry in package.infolist():
            if entry.is_dir() or not entry.filename.startswith(prefix):
                continue
            name = entry.filename.removeprefix(prefix)
            if name in files:
                raise ValueError(f"Duplicate bundled model: {name}")
            files[name] = (entry.file_size, partial(package.open, entry))
        verify_models(files)


def main() -> None:
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--models-directory", type=Path)
    mode.add_argument("--archive", type=Path)
    parser.add_argument("--portable-name")
    args = parser.parse_args()
    if args.models_directory is not None:
        verify_directory(args.models_directory)
    elif args.portable_name:
        verify_archive(args.archive, args.portable_name)
    else:
        parser.error("--archive requires --portable-name")
    print("Verified bundled Dettato and Beat This! models")


if __name__ == "__main__":
    main()
