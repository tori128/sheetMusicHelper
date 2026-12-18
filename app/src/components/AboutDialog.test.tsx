import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DesktopApi, ModelProfile } from "../types";
import { AboutDialog } from "./AboutDialog";

const model: ModelProfile = {
  id: "model-1",
  profileName: "Dettato 2.0.1",
  modelPath: "D:\\models\\model.safetensors",
  fileName: "model.safetensors",
  sha256: "a".repeat(64),
  variant: "dettato",
  dtype: "float32",
  defaultBackend: "CPU",
};

describe("AboutDialog", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows versions, registered model hashes and bundled licenses", async () => {
    Object.defineProperty(window, "desktopApi", {
      configurable: true,
      value: {
        getAboutInfo: vi.fn().mockResolvedValue({
          appVersion: "0.1.0",
          engineVersion: "2.0.1",
          notices: [
            { name: "THIRD_PARTY_NOTICES.txt", text: "notices" },
            { name: "Dettato/LICENSE", text: "Apache License" },
            {
              name: "Dettato/NOTICE",
              text: "Copyright 2026 KobiMusic",
            },
          ],
        }),
      } as unknown as DesktopApi,
    });

    render(<AboutDialog models={[model]} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText("0.1.0")).toBeInTheDocument();
      expect(screen.getByText("2.0.1")).toBeInTheDocument();
    });
    expect(screen.getByText("Dettato 2.0.1")).toBeInTheDocument();
    expect(screen.getByText("a".repeat(64))).toBeInTheDocument();
    expect(screen.getByText("Apache-2.0")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Dettato/LICENSE"));
    expect(screen.getByText("Apache License")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Dettato/NOTICE"));
    expect(
      screen.getByText("Copyright 2026 KobiMusic"),
    ).toBeInTheDocument();
  });
});
