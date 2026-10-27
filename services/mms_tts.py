"""Optional Meta MMS inference service; run separately from the Sites Worker.
Install services/requirements.txt, set MMS_API_TOKEN, then:
  uvicorn services.mms_tts:app --host 0.0.0.0 --port 8000
Set TTS_URL to https://<your-host>/tts and TTS_TOKEN to the same token.
Model weights use CC-BY-NC 4.0. No weights are bundled or downloaded here until startup.
"""
import io
import os
import secrets
from threading import Lock
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException, Response
from pydantic import BaseModel, Field
import scipy.io.wavfile
import torch
from transformers import AutoTokenizer, VitsModel

model = tokenizer = None
lock = Lock()

@asynccontextmanager
async def lifespan(app):
    global model, tokenizer
    if not os.environ.get('MMS_API_TOKEN'):
        raise RuntimeError('Set MMS_API_TOKEN before exposing this service.')
    model_id = 'facebook/mms-tts-eng'
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    model = VitsModel.from_pretrained(model_id)
    model.eval()
    yield

app = FastAPI(lifespan=lifespan)
class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=600)

@app.post('/tts')
def synthesize(body: Speech, authorization: str = Header(default='')):
    expected = 'Bearer ' + os.environ['MMS_API_TOKEN']
    if not secrets.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail='Unauthorized')
    with lock, torch.inference_mode():
        inputs = tokenizer(body.text, return_tensors='pt')
        waveform = model(**inputs).waveform[0].cpu().numpy()
    audio = io.BytesIO()
    scipy.io.wavfile.write(audio, model.config.sampling_rate, waveform)
    return Response(audio.getvalue(), media_type='audio/wav')
