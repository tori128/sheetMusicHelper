# 公開・配布チェックリスト

[English](DISTRIBUTION.en.md)

この文書は法的助言ではない。公開者は、配布地域と配布方法に応じて専門家へ確認する。

## ソースリポジトリを公開する場合

1. `git status --ignored`を実行し、`models/`、`UserData/`、`.ecaproj`、音源、
   生成した実行ファイルのGit追跡数が0であることを確認する。
2. `LICENSE`、日英のREADME・利用ガイド・第三者通知、本書、ロックファイルを含める。
3. 公開対象コミットへタグを付け、利用者向けの変更内容、修正された不具合、利用上の制約を
   リリースノートへ記載する。
4. プロジェクト本体はMIT Licenseである。[`LICENSE`](../../LICENSE)、
   [README](../../README.md)、[利用ガイド](../USER_GUIDE.md)、それぞれの英語版、パッケージ情報、
   配布物内のライセンス表示を一致させる。

## 公開文書の作成と確認

リリースノートはアプリ利用者向けに記述する。各変更項目には、利用者が行う操作、
変更前の症状、変更後の挙動のうち、その変更を理解するために必要な内容を記載する。

自動テスト、型検査、ビルド検証の実行結果は、CIログまたは開発者向けの検証記録へ保存する。
精度比較は、評価対象、入力条件、指標の定義、測定結果を開発者向けの評価文書へ記載する。
リリースノートで精度改善を説明する場合は、対象となる入力条件と利用者への影響を示し、
対応する評価文書を参照する。

公開前に、生成済みの`RELEASE_NOTES.md`を読み、各変更項目から利用者にとっての変更が
分かることを確認する。GitHub Release本文と添付する`RELEASE_NOTES.md`を照合し、
この確認を終えた文面を公開する。

## Windows版を公開する場合

公開する配布物について、次の条件をすべて満たしていることを確認する。

### 音源分離モデル

推奨モデルはBS-RoFormer SW Fixedである。実装元の
Music-Source-Separation-TrainingリポジトリはMITだが、チェックポイントの配布ページには
重み固有の利用許諾条件の記載がなく、ライセンス表示は`Unknown`である。モデルが未配置の場合、
アプリはこの警告とファイル情報を表示し、利用者の確認後にHugging Faceから取得する。

- モデルページ:
  <https://huggingface.co/enerjazzer/BS-ROFO-SW-Fixed/tree/main>
- ファイルサイズ: `699412152` bytes
- SHA-256:
  `24e7d35ee9c64415673d3fd33e06a67cac2c103c5df6267ba1576459c775916e`

Windows版は以下に記載するDettatoとBeat This!の同梱ファイルを検査する。利用者はアプリの取得画面で音源分離モデルを取得できる。

### 拍解析モデル

Beat This! final0はMIT Licenseのモデル重みであり、Windows本体の
`resources/models/beat-this/final0.ckpt`へ同梱する。ビルドと配布検査は、
81,058,141 bytesとSHA-256
`8c328b45f59d8dd3dff219253ff6a8d6482be57d0133a29140e2febbf8eb8331`を検証する。
取得元は<https://github.com/CPJKU/beat_this>および
<https://cloud.cp.jku.at/public.php/dav/files/7ik4RrBKTS273gp/final0.ckpt>である。
`resources/licenses/Beat_This/LICENSE`と`MODEL_NOTICE.txt`を同梱する。

### LGPLコンポーネント

同梱物は公式ソースから`scripts/build_ffmpeg_lgpl.ps1`で作成する
FFmpeg 8.1.2の最小Windowsビルドである。GPLまたはnonfree機能と外部ライブラリを
無効にし、使用する音声形式とWave出力だけを有効にする。この構成のライセンスは
GNU LGPL version 2.1 or laterである。

- FFmpeg公式ソース:
  <https://ffmpeg.org/releases/ffmpeg-8.1.2.tar.xz>
- ソースSHA-256:
  `464beb5e7bf0c311e68b45ae2f04e9cc2af88851abb4082231742a74d97b524c`
- ビルドスクリプト: `scripts/build_ffmpeg_lgpl.ps1`

Pythonバックエンドには、LGPL version 2.1 or laterのlibsndfile 1.2.2と
Python-SoXR 1.1.0も含まれる。

- libsndfile公式ソース:
  <https://github.com/libsndfile/libsndfile/releases/download/1.2.2/libsndfile-1.2.2.tar.xz>
- libsndfileソースSHA-256:
  `3799ca9924d3125038880367bf1468e53a1b7e3686a934f098b7e1d286cdb80e`
- libsndfileビルドスクリプト: `scripts/build_libsndfile_lgpl.ps1`
- Python-SoXR公式ソース:
  <https://files.pythonhosted.org/packages/ed/11/27cebce4a108f77afea7c80545115536b45e3f11ebfb914f638fdd9ba847/soxr-1.1.0.tar.gz>
- Python-SoXRソースSHA-256:
  `9f228ae21c78fa9359ca98d8a5e8e91f30639e438e574133dace62c5b5309e44`

公開者は次を行う。

1. `FFmpeg/LICENSE`、`FFmpeg/COPYING.LGPLv3`、`FFmpeg/LICENSE.md`、
   `FFmpeg/README.txt`と、Pythonパッケージから収集したlibsndfile／SoXRの
   ライセンス文を配布フォルダ内に保持する。
2. 3コンポーネントの検証済み公式ソースとFFmpeg／libsndfileビルド手順を含む
   `EarCopyAssist-<version>-copyleft-sources.zip`を、
   Windowsバイナリと同じGitHub Releaseから取得可能にする。
3. バージョン、ソースSHA-256、ビルド設定が、`THIRD_PARTY_NOTICES.md`、
   `THIRD_PARTY_NOTICES.en.md`、対応ソースZIP内の`README.txt`で一致することを確認する。
4. FFmpegのconfigureオプションを`FFmpeg/README.txt`と照合する。構成を変更した場合は、
   変更後のライセンスと対応ソース提供条件を確認する。
5. GitHub Release本文にFFmpegの名称、GNU LGPL version 2.1 or later、
   対応ソースZIPのファイル名を表示する。

この方法では、利用したLGPLコンポーネントのソース一式をバイナリと並べて提供する。
配布時点の対応ソースをReleaseへ保存し、取得可能な状態を維持する。

### Dettatoの採譜モデル

Dettato 2.0.1の重み4件と設定ファイル4件を`resources/models/dettato/`へ収録する。コードと公開された重みにはApache-2.0が適用される。
`scripts/download_dettato_models.py`で`src/earcopy_service/dettato-models.json`に記録したファイルを取得する。`scripts/verify_bundled_models.py`で配布フォルダーと配布ZIPのファイルを照合する。
`resources/licenses/Dettato/`へ配布元の`LICENSE`と`NOTICE`、取得元を示す`MODEL_SOURCES.txt`を収録する。

### 依存パッケージの更新

本書と外部ソフトウェアの通知には、配布元の最新版ではなく、EarCopy Assistが
実際に使用するバージョンを記載する。

1. Pythonパッケージは`uv.lock`、JavaScriptパッケージは`app/package-lock.json`を更新する。
2. `THIRD_PARTY_NOTICES.md`と`THIRD_PARTY_NOTICES.en.md`のバージョン、
   ライセンス、取得元、必要な通知を更新する。
3. 配布物へ収録する`LICENSE`、`COPYING`、`NOTICE`ファイルを更新する。
4. 文書検査を実行し、ロックファイルと日英両文書の不一致がないことを確認する。

### その他の同梱物

- 拍位置の解析処理のMITライセンスと出典を`resources/licenses/Beat_Grid/`に保持する。
- MuseScore Generalの`LICENSE.md`、`README.md`、`SAMPLE_SOURCES.csv`、
  `VERSION`、`SOURCE.md`を保持する。SoundFont本体のSHA-256が
  `5b85b6c2c61d10b2b91cddd41efcce7b25cd31c8271d511c73afafbef20b6fa3`
  と一致することを確認する。
- SpessaSynthのApache-2.0本文を保持する。
- PythonパッケージのLICENSE、COPYING、NOTICEを保持する。
- Electronの`LICENSE.electron.txt`と`LICENSES.chromium.html`を収録する。
- `THIRD_PARTY_NOTICES.md`と`THIRD_PARTY_NOTICES.en.md`に記載したファイルの
  SHA-256を再計算し、一致を確認する。

## リリース検証

[全体テスト設計](TESTING.md)のUC-01〜36と組合せ表を、公開候補の受入条件として使用する。
実行記録に候補SHA-256、環境、ケース別の結果と証拠を記載し、公開責任者が照合する。
必須ケースの未実行・失敗・期待値未確定が残る候補は受入未完了とする。
以下のビルド・スモーク・資産検査は受入証拠の一部である。ケース別の自動判定は追加実装対象である。

配布物の作成は、後述の`Windows Release`ワークフローを実行する。
各実行はテスト、ビルド、パッケージ化、ZIP全体の検査、CI実行元の照合を行う。
`build-release-package.ps1`と`verify-release-package.ps1`は、標準GitHub-hosted runnerの
リポジトリ、コミット、ワークフロー名、実行ID、モデル取得先のバージョンを照合する。

`app/release-assets/`に次のファイルが生成される。Windows版パート数は圧縮後の
サイズによって増減する。

- `EarCopyAssist-<version>-win-x64.z01`
- `EarCopyAssist-<version>-win-x64.z02`以降（存在する場合）
- `EarCopyAssist-<version>-win-x64.exe`
- `EarCopyAssist-<version>-copyleft-sources.zip`
- `RELEASE_NOTES.md`
- `SHA256SUMS.txt`

各Release assetのサイズは2 GiB未満とする。Windows版の全分割ボリューム、自己解凍ZIP、
LGPL対応ソースZIPを同じReleaseへ添付する。

`package:release`は追跡対象ファイルに未コミット変更がある場合は失敗する。
自己解凍ZIPに格納したWindows ZIPの`BUILD_INFO.txt`とリリースノートには、ビルド元の40桁Gitコミットを
記録する。`verify:release`は分割ZIPのボリューム番号、自己解凍ZIP、再結合、各資産のSHA-256、
2 GiB制限、パス構造、必須ファイル、モデル重みと`UserData`の
非混入、対応ソース、ビルド元コミットを再検証する。

### Release公開

通常の`.github/workflows/ci.yml`は、モデル重みを使用しない単体テスト、型検査、
Renderer応答不能時の終了回帰を実行する。

#### GitHub Actionsによるパッケージ化

`.github/workflows/windows-release.yml`は手動実行で起動し、GitHubの`windows-release` environmentを使用する。標準GitHub-hosted Windows runnerでDettatoとBeat This!を取得・検証してから本体を作成する。

Node.js 24、Python 3.11、uv、MSYS2 MINGW64はワークフローが設定する。MSYS2のインストール先は`EARCOPY_MSYS2_ROOT`としてFFmpegとlibsndfileのビルドに渡す。

#### CIの起動手順

通常CIは`.github/workflows/ci.yml`で定義する。任意のブランチをGitHubへPushすると
自動起動し、Pythonテスト、Rendererテスト、型検査、Electron main processのコンパイル、
Renderer応答不能時の終了試験を実行する。

```powershell
git push origin <branch>
```

GitHub画面から手動実行する場合は、リポジトリの`Actions`から`CI`を選択し、
`Run workflow`で対象ブランチを指定する。GitHub CLIでは次を実行する。

```powershell
gh workflow run ci.yml --ref <branch>
```

Windows版パッケージ化CIは、`.github/workflows/windows-release.yml`が既定ブランチへ
Pushされた後に手動実行する。GitHub画面では、リポジトリの`Actions`から
`Windows Release`を選択し、`Run workflow`で対象ブランチと`release_tag`を指定する。
`release_tag`を空欄にした場合は、`app/package.json`のバージョンへ`v`を付けたタグを使用する。

GitHub CLIから既定のタグで起動する場合:

```powershell
gh workflow run windows-release.yml --ref master
```

タグを指定して起動する場合:

```powershell
gh workflow run windows-release.yml --ref master -f release_tag=v0.1.0
```

実行状況はGitHubの`Actions`画面、または次のコマンドで確認する。

```powershell
gh run list --workflow windows-release.yml
gh run watch <run-id> --exit-status
```

成功時は指定タグの下書きReleaseを作成する。最終検査は全添付ファイルを再取得し、SHA-256、作成者`github-actions[bot]`、対象コミット、CI実行IDを照合する。
検査で失敗した実行は、その実行のコミットを対象とする下書きReleaseを削除する。

ワークフローはテスト、型検査、同梱モデル検査、FFmpegとlibsndfileのビルド、
Electronパッケージ化、パッケージ起動試験、自己解凍ZIP作成、Release asset検査を順に実行する。
成功時はWindows版の全`.zNN`ボリューム、`.exe`、対応ソースZIP、
`RELEASE_NOTES.md`、`SHA256SUMS.txt`を同じ下書きReleaseへ登録する。
`app/release-validation/`のJSON検査結果はActions artifactとして保存する。

公開責任者は、CIの成功、Actionsの`release-validation/ci-provenance.json`、
下書きのリリースノート、クリーンWindows受入試験を照合し、確認した下書きをGitHub画面から公開する。

配布物の機密情報検査はZIP内の全ファイル、PyInstallerの圧縮Pythonコードと文字列定数、
標準ライブラリのZIP、Electron ASAR、自己解凍プログラムを対象とする。
インストール元の`direct_url.json`は収集対象から除外し、本体のdistribution metadataは
実行時のバージョン取得に必要な`METADATA`を収録する。
検出結果は分類とファイル識別用SHA-256を保存する。

公開前に、クリーンなWindows環境へ配布フォルダ一式を配置して`EarCopyAssist.exe`を起動し、
起動、同梱Dettatoでの採譜、音源分離、MIDI/MusicXML出力、
ライセンス表示を確認する。

### クリーンWindows受入試験

クリーン環境の作成はホスト設定や費用へ影響する。実行環境、設定変更、費用を提示し、
公開責任者の承認後に次を実施する。

1. GitHub ReleaseからWindows版の全`.zNN`ボリューム、`.exe`、対応ソースZIP、
   `SHA256SUMS.txt`を取得し、
   すべてのSHA-256を照合する。
2. 全ボリュームと`.exe`を同じフォルダーに置き、`.exe`を実行して1つの
   `EarCopyAssist-<version>-win-x64`フォルダーへ展開できることを確認する。
3. アプリを起動し、同梱のDettatoで直接採譜できることを確認する。
4. 新規プロジェクト画面でBS-RoFormer SW Fixedのライセンス`Unknown`、配布ページ、
   699412152 bytes、保存先、SHA-256が表示されることを確認し、確認欄を選択して
   ダウンロードする。完了後に音源分離を選択できることを確認する。
5. 30秒の権利処理済み音源で直接採譜と音源分離後採譜を実行する。各工程で
   進捗、キャンセル、キャンセル後の編集、コード解析を確認する。
6. 再生モードを順に選択する。原音では採譜トラックがMute、採譜結果では原音・分離音源が
   Mute、左右比較では両側のMute／Soloがすべて解除されることを確認する。
7. 複数パートのSolo、採譜結果モードにおけるSolo対象採譜トラックの追加Mute、左右比較に
   おける採譜トラックと対応分離音源のMute／Solo連動を確認する。分離音源がないプロジェクト
   では、採譜トラックのMute／Solo操作後も原音全体が再生されることを確認する。
8. ノート編集、MIDI、MusicXML、分離WAV、`.ecaproj`保存／再読込を確認する。MIDIには
   画面上の音符位置、MusicXMLには書き出し画面で選択した音符の分解能が適用されることを
   確認する。
9. アプリを終了し、タスクマネージャーで`EarCopyAssist.exe`と
   `earcopy_service.exe`の実行数が0であることを確認する。
10. ライセンス画面と`licenses/`、対応ソースZIPの内容を確認する。

### コード署名

現行0.1.0のAuthenticode状態は`NotSigned`である。署名証明書の取得は費用と本人確認を
伴うため、購入・申請には公開責任者の承認を必要とする。署名前後の状態は次で確認できる。

```powershell
.\scripts\check_authenticode.ps1
.\scripts\check_authenticode.ps1 -RequireValid
```

署名する場合は、少なくとも配布本体の`EarCopyAssist.exe`と内蔵`earcopy_service.exe`を
同一公開者証明書で署名し、
タイムスタンプを付与する。署名後にパッケージを再生成し、ハッシュとスモークテストを
やり直す。

## 利用者が処理する音源

利用者は、入力する録音物、生成されるステム、MIDI、MusicXMLについて、必要な著作権、
著作隣接権者および収録音源の権利者から許諾を得る。
