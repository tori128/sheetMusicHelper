from pathlib import Path

from earcopy_service.model_downloads import download_dettato_model


if __name__ == "__main__":
    model_root = Path(__file__).resolve().parents[1] / "models" / "dettato"
    directory = download_dettato_model(model_root)
    print(f"Dettato model files verified: {directory}")
