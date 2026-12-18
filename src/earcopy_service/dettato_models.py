from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path


@dataclass(frozen=True, slots=True)
class DettatoModelFile:
    relative_path: Path
    url: str
    size_bytes: int
    sha256: str


_MANIFEST = json.loads(
    Path(__file__).with_name("dettato-models.json").read_text(encoding="utf-8")
)
DETTATO_VERSION = _MANIFEST["version"]
DETTATO_CACHE_VERSION = hashlib.sha256(
    json.dumps(_MANIFEST, sort_keys=True).encode("utf-8")
).hexdigest()
DETTATO_MODEL_FILES = tuple(
    DettatoModelFile(Path(item["path"]), item["url"], item["sizeBytes"], item["sha256"])
    for item in _MANIFEST["files"]
)


@lru_cache(maxsize=32)
def _sha256(path: Path, size: int, modified_ns: int) -> str:
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def dettato_file_matches(path: Path, file: DettatoModelFile) -> bool:
    try:
        info = path.stat()
        return (
            path.is_file()
            and info.st_size == file.size_bytes
            and _sha256(path, info.st_size, info.st_mtime_ns) == file.sha256
        )
    except OSError:
        return False


def verify_dettato_weights(directory: Path) -> None:
    for file in DETTATO_MODEL_FILES:
        path = directory / file.relative_path
        if not dettato_file_matches(path, file):
            raise ValueError(f"DettatoモデルのサイズまたはSHA-256が一致しません: {path}")


def dettato_weights_available(directory: Path) -> bool:
    return all(
        dettato_file_matches(directory / file.relative_path, file)
        for file in DETTATO_MODEL_FILES
    )
