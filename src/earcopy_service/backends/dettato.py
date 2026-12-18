from __future__ import annotations

import os
from collections.abc import Callable
from importlib.util import find_spec
from pathlib import Path
from typing import Literal

from ..dettato_models import verify_dettato_weights
from ..instrument_routing import (
    BASS_INSTRUMENT_IDS,
    GUITAR_INSTRUMENT_IDS,
    PIANO_INSTRUMENT_IDS,
)
from ..instruments import INSTRUMENTS
from ..torch_runtime import MODEL_INITIALIZATION_LOCK
from .base import (
    BackendCapabilities,
    BackendEvent,
    BackendNoteEnd,
    BackendNoteStart,
    BackendProgress,
)


_INSTRUMENT_IDS_BY_PROGRAM = {
    option.program: instrument.id
    for instrument in INSTRUMENTS
    for option in instrument.gm_programs
}
# Map Dettato programs outside the app's General MIDI program list to its instrument groups.
_INSTRUMENT_IDS_BY_PROGRAM.update({
    96: "synth_pad",             # Synth FX
    104: "acoustic_guitar",      # Sitar
    105: "acoustic_guitar",      # Banjo
    106: "acoustic_guitar",      # Shamisen
    107: "orchestral_harp",      # Koto
    108: "chromatic_percussion",  # Kalimba
    109: "flutes",              # Bagpipe
    111: "oboe",                # Shanai
    116: "chromatic_percussion",  # Taiko
    119: "chromatic_percussion",  # Reverse cymbal
    120: "synth_pad",           # Sound effects
})

# A dedicated stem identifies the instrument family if Dettato predicts another.
_DEFAULT_INSTRUMENT_BY_STEM_GROUP = {
    BASS_INSTRUMENT_IDS: "electric_bass",
    PIANO_INSTRUMENT_IDS: "acoustic_piano",
    GUITAR_INSTRUMENT_IDS: "acoustic_guitar",
    frozenset({"voice"}): "voice",
}


class DettatoBackend:
    def __init__(self, device: Literal["cpu", "cuda"]) -> None:
        self._device = device
        self._model = None

    def capabilities(self) -> BackendCapabilities:
        reason = None
        if find_spec("dettato") is None:
            reason = "Dettatoがインストールされていません"
        elif self._device == "cuda":
            import torch

            if not torch.cuda.is_available():
                reason = "対応するNVIDIA GPUが見つかりません"
        return BackendCapabilities(
            name=f"Dettato {self._device.upper()}",
            device=self._device,
            dtypes=("float32",),
            available=reason is None,
            unavailable_reason=reason,
        )

    def load(self, model_path: Path, dtype: str) -> None:
        if dtype != "float32":
            raise ValueError(f"Dettatoは{dtype}に対応していません")
        weights_directory = model_path.resolve().parent.parent
        verify_dettato_weights(weights_directory)

        from dettato import Dettato

        with MODEL_INITIALIZATION_LOCK:
            previous_weights = os.environ.get("DETTATO_WEIGHTS")
            os.environ["DETTATO_WEIGHTS"] = str(weights_directory)
            try:
                self._model = Dettato.from_pretrained(self._device)
            finally:
                if previous_weights is None:
                    del os.environ["DETTATO_WEIGHTS"]
                else:
                    os.environ["DETTATO_WEIGHTS"] = previous_weights

    def transcribe(
        self,
        audio_path: Path,
        instruments: list[str] | None,
        on_event: Callable[[BackendEvent], None],
        *,
        beam_size: Literal[1, 2] = 1,
        prelude_forcing: bool = True,
        batch_size: int = 1,
    ) -> None:
        if self._model is None:
            raise RuntimeError("Dettatoモデルがロードされていません")
        on_event(BackendProgress(completed=0, total=1))
        result = self._model.transcribe(audio_path)
        instrument_ids = frozenset(instruments or ())
        default_instrument_id = _DEFAULT_INSTRUMENT_BY_STEM_GROUP.get(instrument_ids)
        notes_by_instrument: dict[str, list[tuple[float, float, int]]] = {}
        for track in result.tracks:
            instrument_id = (
                "drums"
                if track.is_drum
                else _INSTRUMENT_IDS_BY_PROGRAM.get(track.program)
            )
            if instruments is not None and instrument_id not in instrument_ids:
                instrument_id = None if track.is_drum else default_instrument_id
            if instrument_id is None:
                continue
            notes_by_instrument.setdefault(instrument_id, []).extend(
                (float(onset), float(offset), int(pitch))
                for onset, offset, pitch, _ in track.notes
            )
        event_index = 0
        for instrument_id, notes in notes_by_instrument.items():
            for onset, offset, pitch in sorted(notes, key=lambda note: note[0]):
                on_event(
                    BackendNoteStart(event_index, instrument_id, pitch, onset)
                )
                on_event(BackendNoteEnd(event_index, offset))
                event_index += 1
        on_event(BackendProgress(completed=1, total=1))

    def unload(self) -> None:
        self._model = None
        if self._device == "cuda":
            import torch

            torch.cuda.empty_cache()
