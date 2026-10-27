"""L40S-only temporary snapshot restoration test."""
import modal
from services.modal_tts_benchmark import make_service

app = modal.App("little-farm-tts-restore-test")
L40SSpeech = make_service("L40SSpeech", "L40S", target_app=app, idle_seconds=10)
