"""Preparation only: running this downloads weights to a Modal Volume on CPU.

After `modal setup`:
  modal run services/modal_download_mms.py
Does not deploy a TTS endpoint or allocate a GPU.
"""
import modal

MODEL_ID = "facebook/mms-tts-eng"
REVISION = "c71de0fe7204c83f1c10820a7d696d0b450048ba"
MODEL_PATH = "/models/mms-tts-eng"
app = modal.App("little-farm-mms-download")
volume = modal.Volume.from_name("little-farm-mms-weights", create_if_missing=True)
image = modal.Image.debian_slim(python_version="3.11").pip_install(
    "huggingface_hub==2.3.0"
)


@app.function(image=image, volumes={"/models": volume}, timeout=600)
def download_model():
    from huggingface_hub import snapshot_download

    snapshot_download(
        repo_id=MODEL_ID,
        revision=REVISION,
        local_dir=MODEL_PATH,
        allow_patterns=["*.json", "*.safetensors", "*.txt", "README.md"],
    )
    volume.commit()
    return {"model": MODEL_ID, "revision": REVISION, "path": MODEL_PATH}


@app.local_entrypoint()
def main():
    print(download_model.remote())
