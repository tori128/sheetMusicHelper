from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path
from time import perf_counter

from earcopy_service.backends.dettato import DettatoBackend
from earcopy_service.model_profiles import dettato_model_directory


def main() -> None:
    parser = argparse.ArgumentParser(description="Dettato transcription smoke test")
    parser.add_argument("--model-dir", type=Path, default=dettato_model_directory())
    parser.add_argument("--audio", type=Path, required=True)
    parser.add_argument("--backend", choices=("Auto", "CPU", "CUDA"), default="Auto")
    args = parser.parse_args()
    cuda = DettatoBackend("cuda")
    backend = (
        cuda
        if args.backend == "CUDA" or (args.backend == "Auto" and cuda.capabilities().available)
        else DettatoBackend("cpu")
    )
    capabilities = backend.capabilities()
    if not capabilities.available:
        parser.error(capabilities.unavailable_reason)
    counts: Counter[str] = Counter()
    started = perf_counter()
    try:
        backend.load(args.model_dir / "dettato" / "model.safetensors", "float32")
        loaded_at = perf_counter()
        backend.transcribe(args.audio, None, lambda event: counts.update([type(event).__name__]))
        ended_at = perf_counter()
    finally:
        backend.unload()
    print(json.dumps({
        "backend": capabilities.name,
        "loadSeconds": round(loaded_at - started, 3),
        "transcribeSeconds": round(ended_at - loaded_at, 3),
        "events": dict(counts),
    }, indent=2))


if __name__ == "__main__":
    main()
