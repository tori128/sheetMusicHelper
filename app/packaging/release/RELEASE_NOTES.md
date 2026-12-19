# EarCopy Assist ${VERSION}

EarCopy AssistのWindows x64用ポータブルパッケージです。自己解凍ZIPの`.exe`を実行して展開し、
`EarCopyAssist.exe`を起動してください。

ソースコミット: [${SOURCE_COMMIT}](https://github.com/tori128/sheetMusicHelper/tree/${SOURCE_COMMIT})

## 変更内容

- プロジェクトを保存して最初の画面に戻ったあと、保持された音源をそのまま採譜できるよう修正しました。
- 同梱のDettato 2.0.1で、起動後すぐにオフラインで採譜できます。
- 直接採譜と音源分離後採譜のどちらでも、Dettatoが楽器を自動推定します。
- 推論バックエンドを「Auto」にすると精度設定のエラーで採譜が止まる問題を修正しました。
- アプリのメニューが表示言語（日本語、英語、簡体字中国語）に連動します。
- 配布版で開発者ツールを無効にしました。
- 推定テンポを四捨五入し、編集と書き出しに整数BPMを使用します。
- 左右比較画面から不一致度の表示と計算を削除しました。
- 音源分離後採譜でのドラム成分の追加は、初期設定でオフです。

## 利用上の制約

テンポが変動する音源も、ピアノロール、クオンタイズ、MIDI・MusicXML書き出しには曲全体で同じ平均BPMを使用します。

## 利用条件と対応ソース

EarCopy Assist本体はMIT Licenseです。Dettatoのコードと同梱モデルはApache-2.0です。BS-RoFormer SW Fixedの利用条件はアプリ内の取得画面で確認できます。

FFmpeg 8.1.2はGNU LGPL version 2.1 or laterです。FFmpeg、libsndfile、Python-SoXRの対応ソースは、同じReleaseの`EarCopyAssist-${VERSION}-copyleft-sources.zip`から取得できます。

## ダウンロード

- `EarCopyAssist-${VERSION}-win-x64.zxx`: Windows版自己解凍ZIPの前方ボリューム
- `EarCopyAssist-${VERSION}-win-x64.exe`: Windows版自己解凍ZIP

`.z01`から始まる全ボリュームと対応する`.exe`を同じフォルダーへ置き、`.exe`を実行して展開先フォルダーを選択してください。

## 使用前の準備

音源分離モデルの取得・配置手順は展開後の`README.md`、操作方法は`docs/USER_GUIDE.md`を参照してください。
英語版の操作方法は`docs/USER_GUIDE.en.md`にあります。
