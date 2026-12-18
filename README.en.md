# EarCopy Assist

[日本語](README.md)

![main](docs/assets/main.png)

EarCopy Assist is a Windows application that transcribes instrument parts from audio and provides tools to review, edit, save, and export the result.
It supports direct transcription and transcription after source separation.



## Requirements

- 64-bit Windows 10 or Windows 11
- BS-RoFormer SW Fixed when transcribing after source separation
- A compatible NVIDIA GPU and driver when using CUDA

Transcription can run on the CPU when an NVIDIA GPU is unavailable.

## Installation

1. Download every Windows `.z01` and later split-ZIP volume and the `.exe` from the Assets section of [GitHub Releases](https://github.com/tori128/sheetMusicHelper/releases). Run the `.exe` and select an extraction folder. During extraction, the window shows the percentage, extracted bytes, and current file name.
2. Launch `EarCopyAssist.exe` in the extracted folder. The four Dettato 2.0.1 models are included for offline transcription.

## Features

- **Transcription**: Choose direct transcription or transcription after source separation.
- **Instrument detection**: Dettato detects instruments automatically.
- **Review and editing**: Preview, add, erase by range, move, resize, reassign, undo, and redo notes.
- **Beat-based editing**: Display measures and beats from the estimated tempo and time signature, quantize notes, and set the beat position.
- **Chord display**: Estimate chord names from the transcription.
- **Playback review**: Switch between source audio and transcription, compare them on the left and right channels, and use Mute, Solo, and the metronome.
- **Display language**: Select Japanese, English, or Chinese.
- **Save and export**: Save `*.ecaproj` projects, MIDI, MusicXML, and separated WAV files.



## Documentation

- [User Guide](docs/USER_GUIDE.en.md) / [使い方](docs/USER_GUIDE.md)
- [Performance Evaluation](docs/TRANSCRIPTION_METHOD_BENCHMARK.en.md) / [性能評価](docs/TRANSCRIPTION_METHOD_BENCHMARK.md)
- [Public Tempo, Beat, and Downbeat Evaluation](docs/developer/TEMPO_DOWNBEAT_EVALUATION.en.md) / [テンポ・拍・小節先頭推定の公開評価](docs/developer/TEMPO_DOWNBEAT_EVALUATION.md)



## License

EarCopy Assist itself is provided under the [MIT License](LICENSE).
External software, playback sounds, and ML models remain subject to their respective licenses and terms.
Dettato code and model weights are provided under Apache-2.0.
See [Terms and sources for external software and models](THIRD_PARTY_NOTICES.en.md) for details.
