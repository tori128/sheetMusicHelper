# EarCopy Assist

[English Version](README.en.md)

![main](docs/assets/main.png)

EarCopy Assistは、音源から楽器ごとの演奏情報を採譜し、結果の確認、修正、保存、書き出しを行うWindowsアプリケーションです。  
原音の直接採譜と、音源分離後の採譜に対応しています。



## 必要なもの
- Windows 10またはWindows 11 64ビット版
- 音源分離してから採譜する場合はBS-RoFormer SW Fixed
- CUDAを使用する場合は対応するNVIDIA GPUとドライバ  
※ NVIDIA GPUを使用できない環境ではCPU処理で採譜できます



## インストール

1. [GitHub Releases](https://github.com/tori128/sheetMusicHelper/releases)のAssetsから、Windows版のすべての`.z01`以降の分割ZIPボリュームと`.exe`を取得します。
`.exe`を実行し、展開先フォルダーを選択します。展開中は進捗率、処理済み容量、展開中のファイル名を表示します。
2. 展開したフォルダー内の`EarCopyAssist.exe`を起動します。Dettato 2.0.1の4モデルを同梱しており、オフラインで採譜できます。


## 機能
- **採譜**：原音を直接採譜する方法と、音源分離してから採譜する方法を選べます。
- **楽器の推定**：Dettatoが楽器を自動推定します。
- **確認と修正**：音符の試聴、追加、範囲削除、移動、長さ変更、別パートへの移動、Undo／Redoができます。
- **拍に沿った編集**：推定テンポと拍子に基づく小節・拍表示、クオンタイズ、拍位置の設定ができます。
- **コード名の表示**：採譜結果からコードを推定します。
- **再生による確認**：原音と採譜結果の切替、左右チャンネルでの同時比較、Mute、Solo、メトロノームを利用できます。
- **表示言語**：日本語、英語、中国語から選択できます。
- **保存と書き出し**：`*.ecaproj`（独自形式）、MIDI、MusicXML、分離WAVを保存できます。



## 関連文書
- [使い方](docs/USER_GUIDE.md) / [How to use](docs/USER_GUIDE.en.md)
- [性能評価](docs/TRANSCRIPTION_METHOD_BENCHMARK.md) / [Public transcription benchmark](docs/TRANSCRIPTION_METHOD_BENCHMARK.en.md)
- [テンポ・拍・小節先頭推定の公開評価](docs/developer/TEMPO_DOWNBEAT_EVALUATION.md) / [Public tempo, beat, and downbeat evaluation](docs/developer/TEMPO_DOWNBEAT_EVALUATION.en.md)



## ライセンス
EarCopy Assist本体は[MIT License](LICENSE)で提供します。  
外部ソフトウェア、再生用音源、機械学習モデルには、それぞれのライセンスと利用条件が適用されます。
Dettatoのコードとモデル重みにはApache-2.0が適用されます。
詳細は[外部ソフトウェアとモデルの利用条件・取得元](THIRD_PARTY_NOTICES.md)を参照してください。
