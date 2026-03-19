"""Chatterbox TTS API - Text-to-speech with voice cloning on Modal."""

import modal

# Use this to add R2 tokens:
# modal secret create cloudflare-r2 \
#   AWS_ACCESS_KEY_ID=<r2-access-key-id> \
#   AWS_SECRET_ACCESS_KEY=<r2-secret-access-key>

# Use this to test locally:
# modal run chatterbox_tts.py \
#   --prompt "Hello from Chatterbox [chuckle]." \
#   --voice-key "voices/system/<voice-id>"

# Use this to test CURL:
# curl -X POST "https://<your-modal-endpoint>/generate" \
#   -H "Content-Type: application/json" \
#   -H "X-Api-Key: <your-api-key>" \
#   -d '{"prompt": "Hello from Chatterbox [chuckle].", "voice_key": "voices/system/<voice-id>"}' \
#   --output output.wav

# R2 cloud bucket mount (read-only, replaces Modal Volume)
R2_BUCKET_NAME = "resonanx-ai"
R2_ACCOUNT_ID = "b7f0e1df18580a8e4fe487d2bab065bb"
R2_MOUNT_PATH = "/r2"
r2_bucket = modal.CloudBucketMount(
    R2_BUCKET_NAME,
    bucket_endpoint_url=f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
    secret=modal.Secret.from_name("cloudflare-r2"),
    read_only=True,
)

# Modal setup
image = modal.Image.debian_slim(python_version="3.10").uv_pip_install(
    "chatterbox-tts==0.1.6",
    "fastapi[standard]==0.124.4",
    "peft==0.18.0",
    "boto3==1.37.0",
)
app = modal.App("chatterbox-tts", image=image)

with image.imports():
    import io
    import os
    from pathlib import Path

    import torchaudio as ta
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    from fastapi import (
        Depends,
        FastAPI,
        HTTPException,
        Security,
    )
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import StreamingResponse
    from fastapi.security import APIKeyHeader
    from pydantic import BaseModel, Field

    api_key_scheme = APIKeyHeader(
        name="x-api-key",
        scheme_name="ApiKeyAuth",
        auto_error=False,
    )

    def verify_api_key(x_api_key: str | None = Security(api_key_scheme)):
        expected = os.environ.get("CHATTERBOX_API_KEY", "")
        if not expected or x_api_key != expected:
            raise HTTPException(status_code=403, detail="Invalid API key")
        return x_api_key

    class TTSRequest(BaseModel):
        """Request model for text-to-speech generation."""

        prompt: str = Field(..., min_length=1, max_length=5000)
        voice_key: str = Field(..., min_length=1, max_length=300)
        language_id: str = Field(default="en", max_length=10)
        temperature: float = Field(default=0.8, ge=0.0, le=2.0)
        exaggeration: float = Field(default=0.5, ge=0.0, le=1.0)
        cfg_weight: float = Field(default=0.5, ge=0.0, le=1.0)
        top_p: float = Field(default=1.0, ge=0.0, le=1.0)
        repetition_penalty: float = Field(default=2.0, ge=1.0, le=4.0)
        min_p: float = Field(default=0.05, ge=0.0, le=1.0)


@app.cls(
    gpu="a10g",
    scaledown_window=60 * 5,
    secrets=[
        modal.Secret.from_name("hf-token"),
        modal.Secret.from_name("chatterbox-api-key"),
        modal.Secret.from_name("cloudflare-r2"),
    ],
    volumes={R2_MOUNT_PATH: r2_bucket},
)
@modal.concurrent(max_inputs=10)
class Chatterbox:
    @modal.enter()
    def load_model(self):
        print("Loading Chatterbox Multilingual model...")
        self.model = ChatterboxMultilingualTTS.from_pretrained(device="cuda")
        print("Model loaded successfully.")

    @modal.asgi_app()
    def serve(self):
        web_app = FastAPI(
            title="Chatterbox TTS API",
            description="Text-to-speech with voice cloning",
            docs_url="/docs",
            dependencies=[Depends(verify_api_key)],
        )
        web_app.add_middleware(
            CORSMiddleware,
            allow_origins=["*"],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

        @web_app.post("/generate", responses={200: {"content": {"audio/wav": {}}}})
        def generate_speech(request: TTSRequest):
            print(f"Received request: prompt='{request.prompt[:50]}...', voice='{request.voice_key}', language_id='{request.language_id}'")
            voice_path = Path(R2_MOUNT_PATH) / request.voice_key
            if not voice_path.exists():
                # FUSE mount may not see newly uploaded files in warm containers.
                # Fall back to downloading the audio directly from R2 via S3 API.
                print(f"[Fallback] Voice not found via FUSE at {voice_path}, trying S3 download...")
                try:
                    import boto3
                    import tempfile
                    s3 = boto3.client(
                        "s3",
                        endpoint_url=f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                        aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
                        aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
                        region_name="auto",
                    )
                    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
                    s3.download_fileobj(R2_BUCKET_NAME, request.voice_key, tmp)
                    tmp.flush()
                    voice_path = Path(tmp.name)
                    print(f"[Fallback] Downloaded voice to {voice_path}")
                except Exception as e:
                    print(f"Error: Voice not found and S3 fallback failed: {e}")
                    raise HTTPException(
                        status_code=400,
                        detail=f"Voice not found at '{request.voice_key}'",
                    )

            try:
                audio_bytes = self.generate.local(
                    request.prompt,
                    request.language_id,
                    str(voice_path),
                    request.temperature,
                    request.exaggeration,
                    request.cfg_weight,
                    request.top_p,
                    request.repetition_penalty,
                    request.min_p,
                )
                print("Audio generated successfully.")
                return StreamingResponse(
                    io.BytesIO(audio_bytes),
                    media_type="audio/wav",
                )
            except Exception as e:
                print(f"Generation error: {e}")
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to generate audio: {e}",
                )

        return web_app

    @modal.method()
    def generate(
        self,
        prompt: str,
        language_id: str,
        audio_prompt_path: str,
        temperature: float = 0.8,
        exaggeration: float = 0.5,
        cfg_weight: float = 0.5,
        top_p: float = 1.0,
        repetition_penalty: float = 2.0,
        min_p: float = 0.05,
    ):
        model = self.model
        print(f"Generating with language_id: {language_id}")

        wav = model.generate(
            prompt,
            language_id,
            audio_prompt_path=audio_prompt_path,
            temperature=temperature,
            exaggeration=exaggeration,
            cfg_weight=cfg_weight,
            top_p=top_p,
            repetition_penalty=repetition_penalty,
            min_p=min_p,
        )

        buffer = io.BytesIO()
        ta.save(buffer, wav, model.sr, format="wav")
        buffer.seek(0)
        return buffer.read()


@app.local_entrypoint()
def test(
    prompt: str = "Chatterbox running on Modal [chuckle].",
    voice_key: str = "voices/system/default.wav",
    output_path: str = "/tmp/chatterbox-tts/output.wav",
    temperature: float = 0.8,
    top_p: float = 0.95,
    top_k: int = 1000,
    repetition_penalty: float = 1.2,
    norm_loudness: bool = True,
):
    import pathlib

    chatterbox = Chatterbox()
    audio_prompt_path = f"{R2_MOUNT_PATH}/{voice_key}"
    audio_bytes = chatterbox.generate.remote(
        prompt=prompt,
        audio_prompt_path=audio_prompt_path,
        temperature=temperature,
        top_p=top_p,
        top_k=top_k,
        repetition_penalty=repetition_penalty,
        norm_loudness=norm_loudness,
    )

    output_file = pathlib.Path(output_path)
    output_file.parent.mkdir(parents=True, exist_ok=True)
    output_file.write_bytes(audio_bytes)
    print(f"Audio saved to {output_file}")
