"""Temporary deployed GPU snapshot benchmark; stop app after testing."""
import io
import time
import wave
import modal

APP_NAME = "little-farm-tts-benchmark"
app = modal.App(APP_NAME)
volume = modal.Volume.from_name("little-farm-mms-weights")
image = modal.Image.debian_slim(python_version="3.11").pip_install(
    "torch==2.8.0", "transformers==4.57.1", "numpy==2.2.6", "scipy==1.16.3"
)


def make_service(name, gpu, *, target_app=app, idle_seconds=60):
    class Speech:
        @modal.enter(snap=True)
        def load(self):
            import uuid
            self.snapshot_id = str(uuid.uuid4())
            print("MODEL_INIT snapshot_id=" + self.snapshot_id, flush=True)
            import torch
            from transformers import AutoTokenizer, VitsModel
            self.torch = torch
            torch.set_num_threads(2)
            self.tokenizer = AutoTokenizer.from_pretrained("/models/mms-tts-eng", local_files_only=True)
            self.model = VitsModel.from_pretrained("/models/mms-tts-eng", local_files_only=True).to("cuda").eval()
            for text in ["Hello, welcome to the farm.", "My dog can help you gather the sheep."]:
                with torch.inference_mode():
                    self.model(**self.tokenizer(text, return_tensors="pt").to("cuda"))
            torch.cuda.synchronize()

        @modal.enter()
        def restored(self):
            import uuid
            self.boot_id = str(uuid.uuid4())
            print(f"CONTAINER_READY snapshot_id={self.snapshot_id} boot_id={self.boot_id}", flush=True)

        @modal.method()
        def synthesize(self, text: str):
            import numpy as np
            if not 0 < len(text) <= 600:
                raise ValueError("Text must contain 1–600 characters")
            torch = self.torch
            torch.cuda.synchronize()
            started = time.perf_counter()
            inputs = self.tokenizer(text, return_tensors="pt").to("cuda")
            with torch.inference_mode():
                audio = self.model(**inputs).waveform[0].cpu().numpy()
            torch.cuda.synchronize()
            synthesis_ms = (time.perf_counter() - started) * 1000
            output = io.BytesIO()
            with wave.open(output, "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(self.model.config.sampling_rate)
                wav.writeframes((np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())
            return {"wav": output.getvalue(), "synthesis_ms": synthesis_ms,
                    "server_total_ms": (time.perf_counter() - started) * 1000,
                    "audio_seconds": len(audio) / self.model.config.sampling_rate,
                    "snapshot_id": self.snapshot_id, "boot_id": self.boot_id,
                    "gpu": torch.cuda.get_device_name(0)}

    Speech.__name__ = name
    Speech.__qualname__ = name
    return target_app.cls(
        image=image, gpu=gpu, cpu=2, memory=4096,
        volumes={"/models": volume}, min_containers=0, max_containers=1,
        scaledown_window=idle_seconds, timeout=180, startup_timeout=600,
        enable_memory_snapshot=True,
        experimental_options={"enable_gpu_snapshot": True},
    )(Speech)


H100Speech = make_service("H100Speech", "H100!")
L40SSpeech = make_service("L40SSpeech", "L40S")
