from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Literal
from uuid import NAMESPACE_URL, UUID, uuid5

from pydantic import BaseModel, ConfigDict, Field

from .dettato_models import (
    DETTATO_MODEL_FILES,
    DETTATO_VERSION,
    dettato_weights_available,
)
from .model_validation import ModelVariant

InferenceBackend = Literal["Auto", "CPU", "CUDA"]
TranscriptionModelVariant = ModelVariant | Literal["dettato"]


class ModelProfile(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="forbid")

    id: UUID
    profile_name: str = Field(alias="profileName")
    model_path: str = Field(alias="modelPath")
    file_name: str = Field(alias="fileName")
    sha256: str
    variant: Literal["dettato"] = "dettato"
    dtype: Literal["float32"] = "float32"
    default_backend: InferenceBackend = Field(default="Auto", alias="defaultBackend")


def dettato_model_directory() -> Path:
    override = os.getenv("EARCOPY_DETTATO_MODEL_DIR")
    if override:
        return Path(override)
    root = (
        Path(sys.executable).resolve().parent.parent
        if getattr(sys, "frozen", False)
        else Path(__file__).resolve().parents[2]
    )
    return root / "models" / "dettato"


def dettato_model_profile(directory: Path) -> ModelProfile | None:
    if not dettato_weights_available(directory):
        return None
    relative_path = Path("dettato/model.safetensors")
    model_path = (directory / relative_path).resolve()
    primary = next(file for file in DETTATO_MODEL_FILES if file.relative_path == relative_path)
    return ModelProfile(
        id=uuid5(NAMESPACE_URL, "https://huggingface.co/kobimusic/dettato"),
        profile_name=f"Dettato {DETTATO_VERSION}",
        model_path=str(model_path),
        file_name=model_path.name,
        sha256=primary.sha256,
    )
