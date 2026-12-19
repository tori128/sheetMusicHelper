import { useRef, useState, type DragEvent } from "react";
import {
  ArrowRight,
  CircleHelp,
  FolderOpen,
  Music2,
  Settings as SettingsIcon,
} from "lucide-react";
import type { LocalApiClient } from "../api";
import {
  DEFAULT_SEPARATED_SETTINGS,
  projectStore,
  type NewProjectSourceSelection,
} from "../store/project-store";
import type {
  AudioInfo,
  BackendCapability,
  InferenceBackend,
  InstrumentDefinition,
  ModelProfile,
  ModelDownloadProgressCallback,
  StemSeparationCapability,
} from "../types";
import { BpmInput } from "./BpmInput";
import { AboutDialog } from "./AboutDialog";
import { SettingsDialog } from "./SettingsDialog";
import { SourceSeparationOptions } from "./SourceSeparationOptions";
import { StemModelDownloadDialog } from "./StemModelDownloadDialog";
import { readPostTranscriptionOptions } from "../transcription-option-settings";
import { Localized, useAppLanguage } from "../i18n";
import { LanguageSelect } from "./LanguageSelect";

interface NewProjectScreenProps {
  client: LocalApiClient;
  instruments: InstrumentDefinition[];
  models: ModelProfile[];
  backends: BackendCapability[];
  stemSeparation: StemSeparationCapability;
  initialSourceSelection?: NewProjectSourceSelection | null;
  onStemSeparationChange?(capability: StemSeparationCapability): void;
}

function fileStem(path: string): string {
  const name = path.split(/[\\/]/).pop() ?? "new-project";
  return name.replace(/\.[^.]+$/, "");
}

function availableBackend(
  preferred: InferenceBackend,
  backends: BackendCapability[],
): InferenceBackend {
  if (
    backends.some(
      (backend) => backend.id === preferred && backend.available,
    )
  ) {
    return preferred;
  }
  return backends.find((backend) => backend.available)?.id ?? "CPU";
}

export function NewProjectScreen({
  client,
  instruments,
  models,
  backends,
  stemSeparation,
  initialSourceSelection = null,
  onStemSeparationChange,
}: NewProjectScreenProps) {
  const { locale } = useAppLanguage();
  const [audio, setAudio] = useState<AudioInfo | null>(
    initialSourceSelection?.audio ?? null,
  );
  const [name, setName] = useState(initialSourceSelection?.name ?? "");
  const selectedModel = models[0] ?? null;
  const [backend, setBackend] = useState<InferenceBackend>(
    availableBackend(selectedModel?.defaultBackend ?? "Auto", backends),
  );
  const [bpm, setBpm] = useState(initialSourceSelection?.bpm ?? 120);
  const [beatOffsetSec, setBeatOffsetSec] = useState(
    initialSourceSelection?.beatOffsetSec ?? 0,
  );
  const [numerator, setNumerator] = useState(4);
  const numeratorAtFocus = useRef(numerator);
  const [denominator, setDenominator] = useState<2 | 4 | 8 | 16>(4);
  const [mode, setMode] = useState<"direct" | "separated">("direct");
  const [separatedSettings, setSeparatedSettings] = useState(() =>
    readPostTranscriptionOptions(DEFAULT_SEPARATED_SETTINGS),
  );
  const [busy, setBusy] = useState(false);
  const [measurePositionAnalyzing, setMeasurePositionAnalyzing] =
    useState(false);
  const measurePositionRequestId = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showStemModelDownload, setShowStemModelDownload] = useState(false);

  async function selectAudio() {
    const path = await window.desktopApi.selectAudioFile();
    if (path === null) {
      return;
    }
    await loadAudioPath(path);
  }

  async function loadAudioPath(path: string) {
    measurePositionRequestId.current += 1;
    const requestId = measurePositionRequestId.current;
    setMeasurePositionAnalyzing(false);
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const [infoResult, tempoResult] = await Promise.allSettled([
        client.inspectAudio(path),
        client.estimateTempo(path, numerator, denominator),
      ]);
      if (measurePositionRequestId.current !== requestId) {
        return;
      }
      if (infoResult.status === "rejected") {
        throw infoResult.reason;
      }
      const info = infoResult.value;
      setAudio(info);
      setName(fileStem(path));
      if (tempoResult.status === "fulfilled") {
        const tempo = tempoResult.value;
        setBpm(tempo.bpm);
        const detectedNumerator = tempo.beatsPerBar;
        if (
          detectedNumerator != null && Number.isInteger(detectedNumerator) &&
          detectedNumerator >= 2 && detectedNumerator <= 12
        ) {
          setNumerator(detectedNumerator);
          setDenominator(4);
          const detectedTempo = await client.estimateTempo(path, detectedNumerator, 4);
          if (measurePositionRequestId.current !== requestId) {
            return;
          }
          setBeatOffsetSec(detectedTempo.beatOffsetSec);
        } else {
          setBeatOffsetSec(tempo.beatOffsetSec);
        }
      } else {
        setBeatOffsetSec(0);
        throw tempoResult.reason;
      }
    } catch (reason) {
      if (measurePositionRequestId.current === requestId) {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    } finally {
      if (measurePositionRequestId.current === requestId) {
        setBusy(false);
      }
    }
  }

  async function fitMeasurePosition(
    nextNumerator: number,
    nextDenominator: 2 | 4 | 8 | 16,
  ) {
    if (
      audio === null ||
      busy ||
      !Number.isInteger(nextNumerator) ||
      nextNumerator < 1 ||
      nextNumerator > 12
    ) {
      return;
    }
    const requestId = measurePositionRequestId.current + 1;
    measurePositionRequestId.current = requestId;
    setMeasurePositionAnalyzing(true);
    setError(null);
    try {
      const tempo = await client.estimateTempo(
        audio.absolutePath,
        nextNumerator,
        nextDenominator,
      );
      if (measurePositionRequestId.current === requestId) {
        setBeatOffsetSec(tempo.beatOffsetSec);
      }
    } catch (reason) {
      if (measurePositionRequestId.current === requestId) {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    } finally {
      if (measurePositionRequestId.current === requestId) {
        setMeasurePositionAnalyzing(false);
      }
    }
  }

  async function dropAudio(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file === undefined) {
      return;
    }
    const path = window.desktopApi.getPathForDroppedFile(file);
    if (path) {
      await loadAudioPath(path);
    }
  }

  async function openProject() {
    const path = await window.desktopApi.selectProjectFile();
    if (path === null) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const project = await client.loadProject(path);
      const model =
        models.find(
          (candidate) =>
            candidate.id === project.transcription?.modelProfileId,
        ) ?? null;
      projectStore.openProject(project, model);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  function createProject() {
    if (audio === null || selectedModel === null) {
      return;
    }
    try {
      projectStore.createProject({
        name,
        audio,
        bpm,
        beatOffsetSec,
        numerator,
        denominator,
        instruments,
        instrumentSelectionMode: "automatic",
        model: selectedModel,
        mode,
        separatedSettings,
        backend,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  async function downloadStemModel(onProgress: ModelDownloadProgressCallback) {
    const capability = await client.downloadStemSeparationModel(true, onProgress);
    if (!capability.available) {
      throw new Error(capability.reason || "音源分離モデルを利用できません");
    }
    onStemSeparationChange?.(capability);
    setMode("separated");
    setMessage(
      `${capability.modelName}のダウンロードとSHA-256検証が完了しました。`,
    );
    setShowStemModelDownload(false);
  }

  return (
    <Localized>
    <main className="new-project-screen">
      <section className="welcome-panel">
        <h1>EarCopy Assist</h1>
        <div className="welcome-actions">
          <LanguageSelect />
          <button
            className="header-icon-button"
            type="button"
            aria-label="バージョン・ライセンス"
            title="バージョン・ライセンス"
            onClick={() => setShowAbout(true)}
          >
            <CircleHelp size={17} aria-hidden="true" />
          </button>
          <button
            className="header-icon-button"
            type="button"
            aria-label="設定"
            title="設定"
            onClick={() => setShowSettings(true)}
          >
            <SettingsIcon size={17} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="project-card" aria-label="新規プロジェクト">
        <div className="card-heading">
          <h2>新規プロジェクト</h2>
          <button
            className="open-project-button"
            disabled={busy}
            onClick={() => void openProject()}
          >
            <FolderOpen size={14} aria-hidden="true" />
            .ecaprojを開く
          </button>
        </div>

        <button
          className={audio ? "audio-dropzone has-file" : "audio-dropzone"}
          onClick={selectAudio}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => void dropAudio(event)}
          disabled={busy}
        >
          <span className="dropzone-icon">
            <Music2 size={20} aria-hidden="true" />
          </span>
          {audio ? (
            <>
              <strong>{fileStem(audio.absolutePath)}</strong>
              <span>
                {audio.durationSec.toFixed(1)}秒 · {audio.sampleRate.toLocaleString(locale)} Hz ·{" "}
                {audio.channels} ch
              </span>
            </>
          ) : (
            <>
              <strong>{busy ? "音源を解析中…" : "音源ファイルを選択"}</strong>
              <span>WAV / MP3 / FLAC / OGG / M4A / AAC</span>
            </>
          )}
        </button>

        <label className="form-field">
          <span>プロジェクト名</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="音源を選択すると自動入力されます"
          />
        </label>

        <div className="form-grid">
          <label className="form-field">
            <span>推論バックエンド</span>
            <select
              value={backend}
              onChange={(event) =>
                setBackend(event.target.value as InferenceBackend)
              }
            >
              {backends.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                  disabled={!item.available}
                >
                  {item.available && item.id !== "Auto"
                    ? item.id
                    : `${item.id} · ${item.reason}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="tempo-row">
          <label className="form-field">
            <span>BPM</span>
            <BpmInput
              value={bpm}
              onCommit={setBpm}
            />
          </label>
          <label className="form-field">
            <span>拍子</span>
            <div className="signature-input">
              <input
                type="number"
                aria-label="拍子の分子"
                min="1"
                max="12"
                value={numerator}
                onChange={(event) => setNumerator(Number(event.target.value))}
                onFocus={() => {
                  numeratorAtFocus.current = numerator;
                }}
                onBlur={() => {
                  if (numerator !== numeratorAtFocus.current) {
                    void fitMeasurePosition(numerator, denominator);
                  }
                }}
                disabled={busy}
              />
              <span>/</span>
              <select
                aria-label="拍子の分母"
                value={denominator}
                onChange={(event) => {
                  const value = Number(event.target.value) as 2 | 4 | 8 | 16;
                  setDenominator(value);
                  void fitMeasurePosition(numerator, value);
                }}
                disabled={busy}
              >
                {[2, 4, 8, 16].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label className="form-field mode-field">
            <span>処理モード</span>
            <select
              value={mode}
              onChange={(event) =>
                setMode(event.target.value as "direct" | "separated")
              }
            >
              <option value="direct">直接採譜</option>
              <option
                value="separated"
                disabled={!stemSeparation.available}
              >
                音源分離してから採譜
              </option>
            </select>
          </label>
        </div>

        {mode === "direct" && audio !== null && audio.sampleRate < 40_000 && (
          <p className="model-sample-rate-note">ドラム採譜は40 kHz以上の音源に対応します。</p>
        )}

        {mode === "separated" && (
          <SourceSeparationOptions
            settings={separatedSettings}
            onChange={setSeparatedSettings}
          />
        )}

        {!stemSeparation.available && (
          <section
            className="stem-model-download-notice"
            aria-label="音源分離モデルのダウンロード"
          >
            <div>
              <strong>音源分離モデルがありません</strong>
              <span>ライセンス: {stemSeparation.licenseStatus}</span>
            </div>
            <p>{stemSeparation.reason}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setShowStemModelDownload(true)}
            >
              警告を確認してダウンロード
            </button>
          </section>
        )}
        {selectedModel === null && (
          <p className="error-message" role="alert">
            同梱のDettatoモデルを読み込めません。配布ファイルを展開し直してください。
          </p>
        )}
        {message && <p className="notice">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        <button
          className="primary-button"
          autoFocus={initialSourceSelection !== null && selectedModel !== null}
          disabled={
            audio === null ||
            selectedModel === null ||
            measurePositionAnalyzing ||
            busy
          }
          onClick={createProject}
        >
          採譜を開始
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>
      {showAbout && (
        <AboutDialog models={models} onClose={() => setShowAbout(false)} />
      )}
      {showSettings && (
        <SettingsDialog
          client={client}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showStemModelDownload && !stemSeparation.available && (
        <StemModelDownloadDialog
          capability={stemSeparation}
          onCancel={() => setShowStemModelDownload(false)}
          onDownload={downloadStemModel}
        />
      )}
    </main>
    </Localized>
  );
}
