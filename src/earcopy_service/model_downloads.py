from __future__ import annotations

import hashlib
import shutil
import threading
from pathlib import Path
from tempfile import TemporaryDirectory

import httpx

from .dettato_models import (
    DETTATO_MODEL_FILES,
    dettato_file_matches,
    verify_dettato_weights,
)
from .download_progress import ProgressCallback, report_progress

_DOWNLOAD_LOCK = threading.Lock()


def _download_file(
    api: httpx.Client,
    url: str,
    destination: Path,
    size_bytes: int,
    sha256: str,
    progress_callback: ProgressCallback | None,
    offset: int,
    total: int,
) -> None:
    digest = hashlib.sha256()
    received = 0
    report_progress(progress_callback, "downloading", offset, total)
    with api.stream("GET", url, headers={"Accept-Encoding": "identity"}) as response:
        response.raise_for_status()
        length = response.headers.get("Content-Length")
        if length is not None and int(length) != size_bytes:
            raise ValueError("モデル配布ファイルのサイズが一致しません")
        with destination.open("xb") as output:
            for chunk in response.iter_bytes(chunk_size=1024 * 1024):
                received += len(chunk)
                if received > size_bytes:
                    raise ValueError("モデル配布ファイルの受信サイズが上限を超えました")
                output.write(chunk)
                digest.update(chunk)
                report_progress(progress_callback, "downloading", offset + received, total)
    report_progress(progress_callback, "verifying")
    if received != size_bytes or digest.hexdigest() != sha256:
        raise ValueError("モデル配布ファイルのサイズまたはSHA-256が一致しません")


def download_dettato_model(
    directory: Path,
    *,
    client: httpx.Client | None = None,
    progress_callback: ProgressCallback | None = None,
) -> Path:
    report_progress(progress_callback, "preparing")
    with _DOWNLOAD_LOCK:
        report_progress(progress_callback, "verifying")
        missing = []
        for file in DETTATO_MODEL_FILES:
            destination = directory / file.relative_path
            if dettato_file_matches(destination, file):
                continue
            if destination.exists():
                raise ValueError(f"保存先に異なるDettatoモデルファイルがあります: {destination}")
            missing.append(file)

        if missing:
            directory.parent.mkdir(parents=True, exist_ok=True)
            total = sum(file.size_bytes for file in missing)
            if shutil.disk_usage(directory.parent).free < total:
                raise OSError("モデルの取得に必要な空き容量が不足しています")
            owns_client = client is None
            api = client or httpx.Client(
                follow_redirects=True, timeout=httpx.Timeout(60, connect=30)
            )
            try:
                with TemporaryDirectory(prefix=".dettato-download-", dir=directory.parent) as staging:
                    staging_root = Path(staging)
                    downloaded = 0
                    for file in missing:
                        path = staging_root / file.relative_path
                        path.parent.mkdir(parents=True, exist_ok=True)
                        _download_file(
                            api, file.url, path, file.size_bytes, file.sha256,
                            progress_callback, downloaded, total,
                        )
                        downloaded += file.size_bytes
                    for file in missing:
                        destination = directory / file.relative_path
                        destination.parent.mkdir(parents=True, exist_ok=True)
                        (staging_root / file.relative_path).rename(destination)
            except httpx.HTTPError as exc:
                raise RuntimeError(
                    "モデルを取得できませんでした。ネットワーク接続を確認して再度取得してください"
                ) from exc
            finally:
                if owns_client:
                    api.close()

        verify_dettato_weights(directory)
        return directory.resolve()
