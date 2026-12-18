import hashlib
from dataclasses import replace

import httpx
import pytest
from fastapi.testclient import TestClient

from earcopy_service import dettato_models, model_downloads
from earcopy_service.api import create_app


@pytest.fixture
def model_fixture(tmp_path, monkeypatch):
    root = tmp_path / "models" / "dettato"
    contents = {
        file.url: file.relative_path.as_posix().encode()
        for file in dettato_models.DETTATO_MODEL_FILES
    }
    files = tuple(
        replace(file, size_bytes=len(contents[file.url]),
                sha256=hashlib.sha256(contents[file.url]).hexdigest())
        for file in dettato_models.DETTATO_MODEL_FILES
    )
    monkeypatch.setattr(dettato_models, "DETTATO_MODEL_FILES", files)
    monkeypatch.setattr(model_downloads, "DETTATO_MODEL_FILES", files)
    monkeypatch.setattr("earcopy_service.model_profiles.DETTATO_MODEL_FILES", files)
    monkeypatch.setenv("EARCOPY_DETTATO_MODEL_DIR", str(root))
    return root, files, contents


def test_download_requires_all_eight_pinned_model_files(model_fixture):
    root, files, contents = model_fixture
    bad_download = True

    def serve(request):
        url = str(request.url)
        body = contents[url]
        if bad_download and url == files[-1].url:
            body = b"X" + body[1:]
        return httpx.Response(200, content=body)

    with httpx.Client(transport=httpx.MockTransport(serve)) as remote:
        with pytest.raises(ValueError, match="SHA-256"):
            model_downloads.download_dettato_model(root, client=remote)
        assert not root.exists()

        bad_download = False
        assert model_downloads.download_dettato_model(root, client=remote) == root

    api = TestClient(create_app())
    profiles = api.get("/api/v1/models").json()
    assert len(profiles) == 1
    assert profiles[0]["variant"] == "dettato"
    assert profiles[0]["dtype"] == "float32"
    assert profiles[0]["modelPath"] == str(
        root / "dettato" / "model.safetensors"
    )
    (root / files[-1].relative_path).write_bytes(b"X" + contents[files[-1].url][1:])
    assert api.get("/api/v1/models").json() == []
