import json
import struct

import pytest

from earcopy_service.model_validation import validate_model_file

VARIANT_CONFIGS = {
    "small": {"dim": 768, "num_heads": 12, "num_layers": 14, "card": 1393},
    "medium": {"dim": 1024, "num_heads": 16, "num_layers": 24, "card": 1395},
    "large": {"dim": 1536, "num_heads": 24, "num_layers": 48, "card": 1395},
}


def _write_model(directory, variant):
    directory.mkdir(parents=True)
    header = json.dumps(
        {
            "weight": {
                "dtype": "F32",
                "shape": [1],
                "data_offsets": [0, 4],
            }
        },
        separators=(",", ":"),
    ).encode("utf-8")
    path = directory / "model.safetensors"
    variant_value = {"small": 1.0, "medium": 2.0, "large": 3.0}[variant]
    path.write_bytes(
        len(header).to_bytes(8, "little")
        + header
        + struct.pack("<f", variant_value)
    )
    (directory / "config.json").write_text(
        json.dumps(VARIANT_CONFIGS[variant]),
        encoding="utf-8",
    )
    return path


@pytest.mark.parametrize("variant", ["small", "medium", "large"])
def test_validation_accepts_all_official_model_variants(tmp_path, variant) -> None:
    model_path = _write_model(tmp_path / variant, variant)

    result = validate_model_file(model_path)

    assert result.loadable is True
    assert result.variant == variant
    assert result.tensor_count == 1
    assert result.dtypes == ["F32"]


def test_validation_rejects_variant_mismatch(tmp_path) -> None:
    model_path = _write_model(tmp_path / "model", "small")

    result = validate_model_file(model_path, expected_variant="large")

    assert result.loadable is False
    assert any("一致しません" in error for error in result.errors)
