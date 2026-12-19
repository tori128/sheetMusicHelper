import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LocalApiClient } from "../api";
import { projectStore } from "../store/project-store";
import type {
  BackendCapability,
  DesktopApi,
  InstrumentDefinition,
  ModelProfile,
  PresetDefinition,
  StemSeparationCapability,
} from "../types";
import { NewProjectScreen } from "./NewProjectScreen";
import { LanguageProvider } from "../i18n";

beforeEach(() => {
  projectStore.closeProject();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  projectStore.closeProject();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

const instruments: InstrumentDefinition[] = [
  {
    id: "acoustic_piano",
    displayNameJa: "ピアノ",
    kind: "pitched",
    gmProgram: 0,
    gmPrograms: [{ program: 0, displayNameJa: "ピアノ" }],
  },
];
const presets: PresetDefinition[] = [
  {
    id: "preset-1",
    key: "piano",
    name: "ピアノ",
    trackCount: 1,
    tracks: [
      {
        displayName: "ピアノ",
        instrumentId: "acoustic_piano",
        color: "#4f86d9",
        kind: "pitched",
        order: 1,
      },
    ],
  },
];
const models: ModelProfile[] = [];
const dettatoModel: ModelProfile = {
  id: "dettato-model",
  profileName: "Dettato 2.0.1",
  modelPath: "D:\\resources\\models\\dettato\\dettato\\model.safetensors",
  fileName: "model.safetensors",
  sha256: "a".repeat(64),
  variant: "dettato",
  dtype: "float32",
  defaultBackend: "Auto",
};
const backends: BackendCapability[] = [
  { id: "Auto", available: true, reason: "CPU" },
  { id: "CPU", available: true, reason: "CPU" },
  { id: "CUDA", available: false, reason: "GPUなし" },
];
const availableStemSeparation: StemSeparationCapability = {
  available: true,
  modelDirectory: "D:\\EarCopyAssist\\models\\bs-roformer\\sw-fixed",
  modelName: "BS-RoFormer SW Fixed",
  modelFileName: "BS-Rofo-SW-Fixed.ckpt",
  modelSizeBytes: 699_412_152,
  modelSha256:
    "24e7d35ee9c64415673d3fd33e06a67cac2c103c5df6267ba1576459c775916e",
  licenseStatus: "Unknown",
  sourcePageUrl:
    "https://huggingface.co/enerjazzer/BS-ROFO-SW-Fixed/tree/main",
  reason: "",
};

function renderScreen(
  stemSeparation: Partial<StemSeparationCapability>,
  availableModels: ModelProfile[] = models,
) {
  const capability: StemSeparationCapability = {
    ...availableStemSeparation,
    ...stemSeparation,
  };
  render(
    <LanguageProvider>
      <NewProjectScreen
        client={{} as LocalApiClient}
        instruments={instruments}

        models={availableModels}
        backends={backends}
        stemSeparation={capability}


      />
    </LanguageProvider>,
  );
}

describe("NewProjectScreen stem separation", () => {
  it.each(["direct", "separated"] as const)("starts Dettato in %s mode with automatic instruments", async (mode) => {
    const audioPath = "D:\\music\\song.wav";
    Object.defineProperty(window, "desktopApi", {
      configurable: true,
      value: {
        setDisplayLanguage: vi.fn(),
        selectAudioFile: vi.fn().mockResolvedValue(audioPath),
      },
    });
    const client = {
      inspectAudio: vi.fn().mockResolvedValue({
        absolutePath: audioPath, sha256: "a".repeat(64),
        durationSec: 30, sampleRate: 8000, channels: 2, codecName: "pcm_s16le",
      }),
      estimateTempo: vi.fn().mockResolvedValue({ bpm: 120, beatOffsetSec: 0, beatsPerBar: 4 }),
    } as unknown as LocalApiClient;
    render(<NewProjectScreen client={client} instruments={instruments}
      models={[dettatoModel]} backends={backends} stemSeparation={availableStemSeparation} />);

    const processingMode = screen.getByLabelText("処理モード");
    expect(processingMode).toBeEnabled();
    fireEvent.change(processingMode, { target: { value: mode } });
    expect(processingMode).toHaveValue(mode);
    expect(screen.queryByLabelText("採譜モデル")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /音源ファイルを選択/ }));
    const start = screen.getByRole("button", { name: "採譜を開始" });
    await waitFor(() => expect(start).toBeEnabled());
    const drumRateNote = screen.queryByText("ドラム採譜は40 kHz以上の音源に対応します。");
    if (mode === "direct") {
      expect(drumRateNote).toBeInTheDocument();
    } else {
      expect(drumRateNote).not.toBeInTheDocument();
      expect(screen.getByText("音源分離後の採譜方法", { selector: "summary" })).toBeInTheDocument();
    }
    fireEvent.click(start);

    expect(projectStore.getSnapshot()).toMatchObject({
      model: dettatoModel,
      transcriptionMode: mode,
      transcriptionProfile: "high_accuracy",
      separatedSettings: { drumOnsetGuide: false },
      instrumentSelectionMode: "automatic",
      presetId: null,
      project: { tracks: [] },
    });
  });

  it("changes the new-project screen language", () => {
    renderScreen({});

    fireEvent.change(screen.getByLabelText("Language"), {
      target: { value: "zh" },
    });

    expect(screen.getByRole("heading", { name: "新建项目" })).toBeVisible();
    expect(screen.getByText("项目名称")).toBeVisible();
    expect(window.localStorage.getItem("earcopy-display-language")).toBe("zh");
  });

  it("restores the previous source selection", () => {
    render(
      <NewProjectScreen
        client={{} as LocalApiClient}
        instruments={instruments}

        models={models}
        backends={backends}
        stemSeparation={availableStemSeparation}
        initialSourceSelection={{
          audio: {
            absolutePath: "D:\\music\\previous-song.wav",
            sha256: "c".repeat(64),
            durationSec: 75.5,
            sampleRate: 48000,
            channels: 2,
            codecName: "pcm_s16le",
          },
          name: "前回の曲",
          bpm: 137.5,
          beatOffsetSec: 0.24,
        }}


      />,
    );

    expect(screen.getByText("previous-song")).toBeVisible();
    expect(screen.getByLabelText("プロジェクト名")).toHaveValue("前回の曲");
    expect(screen.getByLabelText("BPM")).toHaveValue(137.5);
  });

  it("starts transcription with the retained audio after returning from a saved project", () => {
    const audio = {
      absolutePath: "D:\\music\\song.wav",
      sha256: "c".repeat(64),
      durationSec: 75.5,
      sampleRate: 48000,
      channels: 2,
      codecName: "pcm_s16le",
    };
    projectStore.createProject({
      name: "曲",
      audio,
      bpm: 137,
      beatOffsetSec: 0.24,
      numerator: 4,
      denominator: 4,
      instruments,
      instrumentSelectionMode: "automatic",
      model: dettatoModel,
    });
    const savedProject = projectStore.getSnapshot().project!;
    projectStore.markSaved(savedProject);
    projectStore.closeProject();
    const estimateTempo = vi.fn();
    const selectAudioFile = vi.fn().mockResolvedValue(null);
    Object.defineProperty(window, "desktopApi", {
      configurable: true,
      value: { selectAudioFile },
    });

    render(
      <NewProjectScreen
        client={{ estimateTempo } as unknown as LocalApiClient}
        instruments={instruments}
        models={[dettatoModel]}
        backends={backends}
        stemSeparation={availableStemSeparation}
        initialSourceSelection={projectStore.getSnapshot().recentSourceSelection}
      />,
    );

    const start = screen.getByRole("button", { name: "採譜を開始" });
    expect(start).toHaveFocus();
    const numerator = screen.getByLabelText("拍子の分子");
    fireEvent.focus(numerator);
    fireEvent.blur(numerator, { relatedTarget: start });
    expect(estimateTempo).not.toHaveBeenCalled();
    expect(start).toBeEnabled();
    fireEvent.click(start);

    const nextProject = projectStore.getSnapshot().project;
    expect(nextProject?.projectId).not.toBe(savedProject.projectId);
    expect(nextProject?.sourceAudio.absolutePath).toBe(audio.absolutePath);
    expect(nextProject?.tempo).toMatchObject({ bpm: 137, beatOffsetSec: 0.24 });
    expect(selectAudioFile).not.toHaveBeenCalled();
  });

  it("updates the measure position after a time-signature change", async () => {
    const estimateTempo = vi.fn().mockResolvedValue({
      bpm: 137.5,
      sampleRate: 22050,
      beatOffsetSec: 0.42,
    });
    render(
      <NewProjectScreen
        client={{ estimateTempo } as unknown as LocalApiClient}
        instruments={instruments}

        models={[dettatoModel]}
        backends={backends}
        stemSeparation={availableStemSeparation}
        initialSourceSelection={{
          audio: {
            absolutePath: "D:\\music\\song.wav",
            sha256: "c".repeat(64),
            durationSec: 75.5,
            sampleRate: 48000,
            channels: 2,
            codecName: "pcm_s16le",
          },
          name: "曲",
          bpm: 137.5,
          beatOffsetSec: 0.24,
        }}


      />,
    );

    fireEvent.change(screen.getByLabelText("拍子の分母"), {
      target: { value: "8" },
    });

    await waitFor(() =>
      expect(estimateTempo).toHaveBeenCalledWith(
        "D:\\music\\song.wav",
        4,
        8,
      ),
    );
    const numeratorInput = screen.getByLabelText("拍子の分子");
    fireEvent.focus(numeratorInput);
    fireEvent.change(numeratorInput, { target: { value: "3" } });
    fireEvent.blur(numeratorInput);
    await waitFor(() =>
      expect(estimateTempo).toHaveBeenCalledWith(
        "D:\\music\\song.wav",
        3,
        8,
      ),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "採譜を開始" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "採譜を開始" }));

    expect(projectStore.getSnapshot().project?.tempo).toMatchObject({
      bpm: 137.5,
      beatOffsetSec: 0.42,
      timeSignature: { numerator: 3, denominator: 8 },
    });
  });

  it("opens a saved project without reading its source audio file", async () => {
    projectStore.createProject({
      name: "保存済みプロジェクト",
      audio: {
        absolutePath: "D:\\deleted\\source.wav",
        sha256: "a".repeat(64),
        durationSec: 30,
        sampleRate: 48000,
        channels: 2,
        codecName: "pcm_s16le",
      },
      bpm: 137,
      beatOffsetSec: 0.24,
      numerator: 4,
      denominator: 4,
      preset: presets[0],
      instruments,
    });
    const trackId = projectStore.getSnapshot().project!.tracks[0].id;
    projectStore.setPlaybackVolume(trackId, 42);
    const savedProject = projectStore.getSnapshot().project!;
    projectStore.closeProject();
    const loadProject = vi.fn().mockResolvedValue(savedProject);
    const estimateTempo = vi.fn();
    Object.defineProperty(window, "desktopApi", {
      configurable: true,
      value: {
        setDisplayLanguage: vi.fn(),
        selectProjectFile: vi.fn().mockResolvedValue("D:\\projects\\song.ecaproj"),
      } as unknown as DesktopApi,
    });
    render(
      <NewProjectScreen
        client={{ loadProject, estimateTempo } as unknown as LocalApiClient}
        instruments={instruments}

        models={models}
        backends={backends}
        stemSeparation={availableStemSeparation}


      />,
    );

    fireEvent.click(screen.getByRole("button", { name: ".ecaprojを開く" }));

    await waitFor(() =>
      expect(projectStore.getSnapshot().screen).toBe("editor"),
    );
    expect(loadProject).toHaveBeenCalledWith("D:\\projects\\song.ecaproj");
    expect(estimateTempo).not.toHaveBeenCalled();
    expect(projectStore.getSnapshot().project?.tempo).toMatchObject({
      bpm: 137,
      beatOffsetSec: 0.24,
    });
    expect(
      projectStore.getSnapshot().project?.tracks[0].playbackVolume,
    ).toBe(42);
  });

  it("reports a missing bundled Dettato model and disables transcription", () => {
    renderScreen({
      available: true,
      modelDirectory: "D:\\models\\bs-roformer\\sw-fixed",
      reason: "",
    });

    expect(screen.getByRole("alert")).toHaveTextContent("同梱のDettatoモデルを読み込めません");
    expect(screen.getByRole("button", { name: "採譜を開始" })).toBeDisabled();
  });

  it("uses the validated transcription method without an expert search setting", () => {
    renderScreen({
      available: true,
      modelDirectory: "D:\\models\\bs-roformer\\sw-fixed",
      reason: "",
    });

    expect(screen.queryByLabelText("候補探索")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "探索を広げる（低速）" }),
    ).not.toBeInTheDocument();
  });

  it("shows the license warning and download action when the model is missing", () => {
    const modelDirectory =
      "D:\\EarCopyAssist\\models\\bs-roformer\\sw-fixed";
    renderScreen({
      available: false,
      modelDirectory,
      reason: `BS-RoFormer SW Fixedモデルが見つかりません。配置先: ${modelDirectory}`,
    });

    expect(
      screen.getByRole("option", { name: "音源分離してから採譜" }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        new RegExp(modelDirectory.replace(/\\/g, "\\\\")),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("ライセンス: Unknown")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "警告を確認してダウンロード" }),
    ).toBeEnabled();
  });

  it.each([
    { name: "no transcription model", availableModels: models },
    { name: "Dettato", availableModels: [dettatoModel] },
  ])("downloads the acknowledged model and selects source-separated mode with $name", async ({ availableModels }) => {
    const missing: StemSeparationCapability = {
      ...availableStemSeparation,
      available: false,
      reason: "BS-RoFormer SW Fixedモデルが見つかりません",
    };
    const downloadStemSeparationModel = vi
      .fn()
      .mockResolvedValue(availableStemSeparation);

    function DownloadScreen() {
      const [capability, setCapability] = useState(missing);
      return (
        <NewProjectScreen
          client={{ downloadStemSeparationModel } as unknown as LocalApiClient}
          instruments={instruments}

          models={availableModels}
          backends={backends}
          stemSeparation={capability}


          onStemSeparationChange={setCapability}
        />
      );
    }

    render(<DownloadScreen />);
    expect(screen.getByRole("option", { name: "音源分離してから採譜" })).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "警告を確認してダウンロード" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "音源分離モデルをダウンロード",
    });
    const confirm = within(dialog).getByRole("checkbox", {
      name: "ライセンスがUnknownであり、利用許諾を確認できないことを理解しました",
    });
    const download = within(dialog).getByRole("button", {
      name: "警告を確認してダウンロード",
    });
    expect(download).toBeDisabled();
    fireEvent.click(confirm);
    fireEvent.click(download);

    await waitFor(() =>
      expect(downloadStemSeparationModel).toHaveBeenCalledWith(true, expect.any(Function)),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("処理モード")).toHaveValue("separated"),
    );
    expect(
      screen.getByRole("option", { name: "音源分離してから採譜" }),
    ).toBeEnabled();
  });

  it("enables source-separated mode when the external model is present", () => {
    renderScreen({
      available: true,
      modelDirectory:
        "D:\\EarCopyAssist\\models\\bs-roformer\\sw-fixed",
      reason: "",
    });

    expect(
      screen.getByRole("option", { name: "音源分離してから採譜" }),
    ).toBeEnabled();

    fireEvent.change(screen.getByLabelText("処理モード"), {
      target: { value: "separated" },
    });
    const details = screen.getByText("音源分離後の採譜方法", {
      selector: "summary",
    });
    expect(details).toBeInTheDocument();
    expect(details.closest("details")).toHaveAttribute("open");
    expect(screen.queryByLabelText(/分離成分別採譜/)).not.toBeInTheDocument();
    const drumGuide = screen.getByLabelText(/音源分離後の発音開始時刻の誤差を低減する/);
    expect(drumGuide).not.toBeChecked();
    fireEvent.click(drumGuide);
    expect(drumGuide).toBeChecked();
    expect(
      screen.getByText(
        "Bass、Piano、Guitar、Vocal、Otherの分離後音源へドラム成分を20%加えて採譜します",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/ピアノ取りこぼし補助/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/途中結果を表示/)).not.toBeInTheDocument();
  });
});
