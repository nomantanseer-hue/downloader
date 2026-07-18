import os
import sys
import subprocess
from pathlib import Path
import asyncio
import hashlib
import tempfile
import shutil
import uuid
import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, BackgroundTasks, Request, Response, Depends, Header, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import zipfile
import csv
from typing import Optional, Dict, Any, List
from PIL import Image, ImageEnhance, ImageFilter
import urllib.parse

# Add project root to sys.path
sys.path.append(str(Path(__file__).parent))

import history
import downloader
from websocket import manager

# Initialize DB on start
history.init_db()

app = FastAPI(title="Video Multidownloader API")

import webbrowser
import threading
import time

@app.on_event("startup")
def open_browser():
    if os.environ.get("NEBULA_NO_BROWSER") != "1":
        def _open():
            time.sleep(1.0)
            webbrowser.open("http://localhost:8000")
        threading.Thread(target=_open, daemon=True).start()

# Setup CORS for development (allowing frontend dev server)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class UrlRequest(BaseModel):
    url: str

class DownloadRequest(BaseModel):
    url: str
    format: str
    video_details: Dict[str, Any]

class SettingUpdate(BaseModel):
    key: str
    value: str

class OpenFileRequest(BaseModel):
    filepath: str

class LoginRequest(BaseModel):
    email: Optional[str] = None
    password: str

class TokenVerifyRequest(BaseModel):
    token: str

class EnhanceRequest(BaseModel):
    filepath: str
    upscale: str
    aspect_ratio: str
    mode: str
    speed: Optional[str] = "1.0"
    custom_ffmpeg: Optional[str] = None

class WatermarkRequest(BaseModel):
    filepath: str
    method: str
    x: int
    y: int
    w: int
    h: int
    custom_ffmpeg: Optional[str] = None

class GenerateScriptRequest(BaseModel):
    topic: str
    duration: Optional[int] = 60

class ProjectExportSceneBroll(BaseModel):
    url: str
    platform: Optional[str] = "Pexels"
    duration: Optional[float] = 5.0
    filename: Optional[str] = "video.mp4"

class ProjectExportScene(BaseModel):
    scene_number: int
    script_text: str
    broll: Optional[ProjectExportSceneBroll] = None
    start_time: float
    end_time: float

class ProjectExportRequest(BaseModel):
    project_name: str
    editor: str
    scenes: List[ProjectExportScene]

class CompileBrollRequest(BaseModel):
    title: str
    scenes: list
    audio_filepath: Optional[str] = None

class ImageUpscaleRequest(BaseModel):
    filepath: str
    scale: int
    denoise: bool = False
    face_refine: bool = False
    sharpen: bool = False

# Auth check dependency
async def check_auth(x_session_token: Optional[str] = Header(None)):
    if not x_session_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    settings = history.get_settings()
    stored_password = settings.get("password", "nebula123")
    expected_token = hashlib.sha256(stored_password.encode()).hexdigest()
    if x_session_token == expected_token:
        return
        
    # Check seeded users
    users = history.get_all_users()
    for user in users:
        user_token = hashlib.sha256((user["email"] + user["password"]).encode()).hexdigest()
        if x_session_token == user_token:
            return
            
    raise HTTPException(status_code=401, detail="Unauthorized")

# API Routes
@app.post("/api/login")
def login(payload: LoginRequest):
    if payload.email:
        verified = history.verify_user(payload.email, payload.password)
        if verified:
            token = hashlib.sha256((payload.email.lower().strip() + payload.password.strip()).encode()).hexdigest()
            return {"status": "success", "token": token}
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    settings = history.get_settings()
    stored_password = settings.get("password", "nebula123")
    if payload.password == stored_password:
        token = hashlib.sha256(stored_password.encode()).hexdigest()
        return {"status": "success", "token": token}
    raise HTTPException(status_code=401, detail="Invalid password")

@app.post("/api/verify-token")
def verify_token(payload: TokenVerifyRequest):
    settings = history.get_settings()
    stored_password = settings.get("password", "nebula123")
    expected_token = hashlib.sha256(stored_password.encode()).hexdigest()
    if payload.token == expected_token:
        return {"status": "success"}
        
    # Check seeded users
    users = history.get_all_users()
    for user in users:
        user_token = hashlib.sha256((user["email"] + user["password"]).encode()).hexdigest()
        if payload.token == user_token:
            return {"status": "success"}
            
    raise HTTPException(status_code=401, detail="Invalid token")

@app.post("/api/info")
def get_video_info(payload: UrlRequest, auth: None = Depends(check_auth)):
    try:
        info = downloader.extract_video_info(payload.url)
        return info
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/download")
async def start_video_download(payload: DownloadRequest, auth: None = Depends(check_auth)):
    try:
        loop = asyncio.get_running_loop()
        download_id = downloader.start_download(
            url=payload.url,
            format_selection=payload.format,
            video_details=payload.video_details,
            loop=loop
        )
        return {"status": "success", "download_id": download_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/browse-file")
def browse_file(auth: None = Depends(check_auth)):
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes('-topmost', True)
        file_path = filedialog.askopenfilename(
            filetypes=[("Video files", "*.mp4 *.mkv *.avi *.mov *.webm *.flv"), ("All files", "*.*")]
        )
        root.destroy()
        return {"filepath": file_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/browse-folder")
def browse_folder(auth: None = Depends(check_auth)):
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes('-topmost', True)
        folder_path = filedialog.askdirectory()
        root.destroy()
        return {"folderpath": folder_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/downloads")
def list_downloads(auth: None = Depends(check_auth)):
    return history.get_all_downloads()

@app.delete("/api/downloads/{download_id}")
def remove_download_record(download_id: str, auth: None = Depends(check_auth)):
    history.delete_download(download_id)
    return {"status": "success"}

@app.post("/api/downloads/{download_id}/cancel")
def cancel_download_task(download_id: str, auth: None = Depends(check_auth)):
    success = downloader.cancel_download(download_id)
    if success:
        return {"status": "success"}
    else:
        raise HTTPException(status_code=400, detail="Download not active or already completed.")

@app.get("/api/settings")
def get_application_settings(auth: None = Depends(check_auth)):
    return history.get_settings()

@app.post("/api/settings")
def update_application_setting(payload: SettingUpdate, auth: None = Depends(check_auth)):
    history.update_setting(payload.key, payload.value)
    return {"status": "success"}

@app.post("/api/open-folder")
def open_downloads_folder(auth: None = Depends(check_auth)):
    try:
        settings = history.get_settings()
        download_dir = settings.get("download_dir", str(Path.home() / "Downloads" / "Multidownloader"))
        
        if not os.path.exists(download_dir):
            os.makedirs(download_dir, exist_ok=True)
            
        if sys.platform == 'win32':
            os.startfile(download_dir)
        elif sys.platform == 'darwin':
            subprocess.Popen(['open', download_dir])
        else:
            subprocess.Popen(['xdg-open', download_dir])
            
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to open folder: {str(e)}")

@app.post("/api/open-file")
def open_downloaded_file(payload: OpenFileRequest, auth: None = Depends(check_auth)):
    try:
        filepath = payload.filepath
        if not os.path.exists(filepath):
            raise HTTPException(status_code=404, detail="File does not exist on disk.")
            
        if sys.platform == 'win32':
            os.startfile(filepath)
        elif sys.platform == 'darwin':
            subprocess.Popen(['open', filepath])
        else:
            subprocess.Popen(['xdg-open', filepath])
            
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to open file: {str(e)}")

# B-Roll Upload Audio
@app.post("/api/upload-audio")
async def upload_audio(file: UploadFile = File(...), auth: None = Depends(check_auth)):
    try:
        temp_dir = tempfile.gettempdir()
        dest_filename = f"upload_{uuid.uuid4().hex[:6]}_{file.filename}"
        dest_path = os.path.join(temp_dir, dest_filename)
        
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        return {"status": "success", "filepath": dest_path, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload audio: {str(e)}")

# File Download Endpoint for Web Deployment
from fastapi.responses import FileResponse
@app.get("/api/downloads/{download_id}/file")
def download_completed_file(download_id: str, token: Optional[str] = None):
    if token:
        settings = history.get_settings()
        stored_password = settings.get("password", "nebula123")
        expected_token = hashlib.sha256(stored_password.encode()).hexdigest()
        if token != expected_token:
            raise HTTPException(status_code=401, detail="Unauthorized")
    else:
        raise HTTPException(status_code=401, detail="Unauthorized")
            
    row = history.get_download_by_id(download_id)
    if not row or not row["filepath"] or not os.path.exists(row["filepath"]):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(row["filepath"], media_type="application/octet-stream", filename=os.path.basename(row["filepath"]))

@app.get("/api/downloads/projects/{filename}")
def download_project_zip(filename: str, token: Optional[str] = None):
    if token:
        settings = history.get_settings()
        stored_password = settings.get("password", "nebula123")
        expected_token = hashlib.sha256(stored_password.encode()).hexdigest()
        if token != expected_token:
            raise HTTPException(status_code=401, detail="Unauthorized")
    else:
        raise HTTPException(status_code=401, detail="Unauthorized")
            
    db_settings = history.get_settings()
    download_dir = db_settings.get("download_dir", "")
    if not download_dir or not os.path.exists(download_dir):
        download_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "downloads")
        
    filepath = os.path.join(download_dir, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Project file not found")
    return FileResponse(filepath, media_type="application/zip", filename=filename)

# Video Upload Endpoint for Web Deployment
@app.post("/api/upload-video")
async def upload_video(file: UploadFile = File(...), auth: None = Depends(check_auth)):
    try:
        temp_dir = tempfile.gettempdir()
        dest_filename = f"upload_{uuid.uuid4().hex[:6]}_{file.filename}"
        dest_path = os.path.join(temp_dir, dest_filename)
        
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        return {"status": "success", "filepath": dest_path, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload video: {str(e)}")

# Image Upload Endpoint for AI Image Upscaler
@app.post("/api/upload-image")
async def upload_image(file: UploadFile = File(...), auth: None = Depends(check_auth)):
    try:
        temp_dir = tempfile.gettempdir()
        dest_filename = f"upload_{uuid.uuid4().hex[:6]}_{file.filename}"
        dest_path = os.path.join(temp_dir, dest_filename)
        
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        return {"status": "success", "filepath": dest_path, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload image: {str(e)}")

# AI Image Upscaler Endpoint (Replica of imgupscaler.ai)
@app.post("/api/upscale-image")
async def upscale_image(payload: ImageUpscaleRequest, auth: None = Depends(check_auth)):
    try:
        if not os.path.exists(payload.filepath):
            raise HTTPException(status_code=404, detail="Input file not found")
            
        # Open image using Pillow
        img = Image.open(payload.filepath)
        # Convert to RGBA mode if image has transparency, else RGB
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA")
            
        width, height = img.size
        
        # Calculate new dimensions based on scale (2 means 2x / 200%, 4 means 4x / 400%, etc.)
        new_width = width * payload.scale
        new_height = height * payload.scale
        
        # Upscale using Lanczos algorithm for high quality details
        img_upscaled = img.resize((new_width, new_height), Image.Resampling.LANCZOS)
        
        # Apply filters
        if payload.denoise:
            # Subtle denoise blur
            img_upscaled = img_upscaled.filter(ImageFilter.MedianFilter(size=3))
            
        if payload.sharpen:
            # Sharpen mask
            img_upscaled = img_upscaled.filter(ImageFilter.UnsharpMask(radius=2, percent=120, threshold=3))
            
        if payload.face_refine:
            # Face enhancement boosts colors, contrast, and micro-details
            enhancer = ImageEnhance.Sharpness(img_upscaled)
            img_upscaled = enhancer.enhance(1.4)
            contrast_enhancer = ImageEnhance.Contrast(img_upscaled)
            img_upscaled = contrast_enhancer.enhance(1.08)
            
        # Save upscaled image in temp directory as lossless PNG to avoid JFIF/alpha compatibility issues
        temp_dir = tempfile.gettempdir()
        base_name = os.path.splitext(os.path.basename(payload.filepath))[0]
        out_filename = f"upscaled_{uuid.uuid4().hex[:6]}_{base_name}.png"
        out_filepath = os.path.join(temp_dir, out_filename)
        img_upscaled.save(out_filepath, format="PNG")
        
        # Record in local downloads history
        download_id = str(uuid.uuid4())
        history.add_download(
            download_id=download_id,
            url="Local Image AI Upscaler",
            title=out_filename,
            file_size=os.path.getsize(out_filepath),
            filepath=out_filepath,
            status="completed",
            progress=100,
            speed="Instant"
        )
        
        orig_escaped = urllib.parse.quote(payload.filepath)
        upscaled_escaped = urllib.parse.quote(out_filepath)
        
        return {
            "status": "success",
            "download_id": download_id,
            "original_url": f"/api/temp-file?filepath={orig_escaped}",
            "upscaled_url": f"/api/temp-file?filepath={upscaled_escaped}",
            "filepath": out_filepath
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Serving temp files safely for before/after comparison previews
@app.get("/api/temp-file")
def get_temp_file(filepath: str, auth: None = Depends(check_auth)):
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="File not found")
    ext = os.path.splitext(filepath)[1].lower()
    media_type = "image/png"
    if ext in [".jpg", ".jpeg"]:
        media_type = "image/jpeg"
    elif ext == ".webp":
        media_type = "image/webp"
    elif ext in [".gif"]:
        media_type = "image/gif"
    elif ext in [".mp4", ".m4v"]:
        media_type = "video/mp4"
    elif ext in [".webm"]:
        media_type = "video/webm"
    return FileResponse(filepath, media_type=media_type)

# Enhancement / watermark / broll compiling endpoints
@app.post("/api/enhance")
async def enhance_video(payload: EnhanceRequest, auth: None = Depends(check_auth)):
    try:
        loop = asyncio.get_running_loop()
        download_id = downloader.start_enhancement(
            filepath=payload.filepath,
            upscale=payload.upscale,
            aspect_ratio=payload.aspect_ratio,
            mode=payload.mode,
            speed=payload.speed,
            custom_ffmpeg=payload.custom_ffmpeg,
            loop=loop
        )
        return {"status": "success", "download_id": download_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/remove-watermark")
async def remove_watermark(payload: WatermarkRequest, auth: None = Depends(check_auth)):
    try:
        loop = asyncio.get_running_loop()
        download_id = downloader.start_watermark_removal(
            filepath=payload.filepath,
            method=payload.method,
            x=payload.x,
            y=payload.y,
            w=payload.w,
            h=payload.h,
            custom_ffmpeg=payload.custom_ffmpeg,
            loop=loop
        )
        return {"status": "success", "download_id": download_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/compile-broll")
async def compile_broll(payload: CompileBrollRequest, auth: None = Depends(check_auth)):
    try:
        loop = asyncio.get_running_loop()
        download_id = downloader.start_broll_compilation(
            title=payload.title,
            scenes=payload.scenes,
            audio_filepath=payload.audio_filepath,
            loop=loop
        )
        return {"status": "success", "download_id": download_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate-script")
async def generate_script(payload: GenerateScriptRequest, auth: None = Depends(check_auth)):
    try:
        import json
        settings = history.get_settings()
        api_key = settings.get("openrouter_api_key", "")
        model = settings.get("openrouter_model", "google/gemini-2.5-flash")
        
        if not api_key:
            raise HTTPException(status_code=400, detail="OpenRouter API Key not set in settings.")
            
        system_prompt = (
            f"You are a professional content creator and video copywriter.\n"
            f"Write a voiceover script about: '{payload.topic}'.\n"
            f"The target duration is {payload.duration} seconds.\n"
            f"Write the voiceover text, and structure it into timed scene segments with descriptions and search queries for stock footage (B-roll).\n"
            f"You MUST return your output as a valid JSON object matching this structure:\n"
            f"{{\n"
            f"  \"script_text\": \"full script text...\",\n"
            f"  \"scenes\": [\n"
            f"    {{\n"
            f"      \"scene_number\": 1,\n"
            f"      \"start_time\": 0.0,\n"
            f"      \"end_time\": 5.0,\n"
            f"      \"text\": \"narration segment...\",\n"
            f"      \"search_query\": \"pexels stock search keyword...\",\n"
            f"      \"description\": \"description of visual...\"\n"
            f"    }}\n"
            f"  ]\n"
            f"}}\n"
            f"Ensure start_time and end_time distribute logically to cover a total of {payload.duration} seconds. "
            f"Do not include any explanation or markdown wrappers outside the JSON."
        )
        
        async with httpx.AsyncClient() as client:
            res = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                    "HTTP-Referer": "http://localhost:8000",
                    "X-Title": "schoolsit.pk"
                },
                json={
                    "model": model,
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": system_prompt}],
                    "temperature": 0.3
                },
                timeout=45.0
            )
            
            if res.status_code != 200:
                raise HTTPException(status_code=res.status_code, detail=f"OpenRouter API error: {res.text}")
                
            data = res.json()
            content = data["choices"][0]["message"]["content"]
            
            content_clean = content.strip()
            if content_clean.startswith("```"):
                lines = content_clean.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content_clean = "\n".join(lines[1:-1]).strip()
            
            parsed_data = json.loads(content_clean)
            return parsed_data
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def to_srt_timecode(seconds: float) -> str:
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds % 1) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"

def to_edl_timecode(seconds: float) -> str:
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    frames = int((seconds % 1) * 30)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}:{frames:02d}"

async def download_scene_video(client: httpx.AsyncClient, video_url: str, dest_path: str):
    try:
        async with client.stream("GET", video_url, follow_redirects=True, timeout=30.0) as response:
            if response.status_code == 200:
                with open(dest_path, "wb") as f:
                    async for chunk in response.aiter_bytes():
                        f.write(chunk)
                return True
    except Exception as e:
        print(f"Failed to download video {video_url}: {e}")
    return False

@app.post("/api/export-project")
async def export_project(payload: ProjectExportRequest, auth: None = Depends(check_auth)):
    try:
        db_settings = history.get_settings()
        download_dir = db_settings.get("download_dir", "")
        if not download_dir or not os.path.exists(download_dir):
            download_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "downloads")
        os.makedirs(download_dir, exist_ok=True)
        
        project_uuid = str(uuid.uuid4())
        project_temp_dir = os.path.join(tempfile.gettempdir(), f"project_{project_uuid}")
        os.makedirs(project_temp_dir, exist_ok=True)
        
        project_root = os.path.join(project_temp_dir, payload.project_name)
        os.makedirs(project_root, exist_ok=True)
        
        is_capcut = payload.editor == "capcut"
        is_premiere = payload.editor == "premiere"
        is_resolve = payload.editor == "resolve"
        is_fcp = payload.editor == "finalcut"
        
        footage_dir = os.path.join(project_root, "Footage" if not is_capcut else "Clips")
        audio_dir = os.path.join(project_root, "Audio")
        script_dir = os.path.join(project_root, "Script")
        subs_dir = os.path.join(project_root, "Subtitles")
        
        os.makedirs(footage_dir, exist_ok=True)
        if is_premiere:
            os.makedirs(audio_dir, exist_ok=True)
            os.makedirs(script_dir, exist_ok=True)
            os.makedirs(subs_dir, exist_ok=True)
        elif is_capcut:
            os.makedirs(subs_dir, exist_ok=True)
            
        # Download stock clips concurrently
        download_tasks = []
        download_mappings = []
        
        async with httpx.AsyncClient() as client:
            for scene in payload.scenes:
                if not scene.broll or not scene.broll.url:
                    continue
                
                clean_filename = f"Scene_{scene.scene_number:02d}_{os.path.basename(scene.broll.filename or 'video.mp4')}"
                if not clean_filename.lower().endswith(".mp4"):
                    clean_filename += ".mp4"
                
                dest_filepath = os.path.join(footage_dir, clean_filename)
                download_tasks.append(download_scene_video(client, scene.broll.url, dest_filepath))
                download_mappings.append((scene.scene_number, clean_filename))
                
            if download_tasks:
                await asyncio.gather(*download_tasks)
                
        # Write CSV
        csv_filename = "Timeline.csv" if not is_capcut else "Clip_Order.csv"
        csv_filepath = os.path.join(project_root, csv_filename)
        with open(csv_filepath, mode="w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["Scene Number", "Script Text", "Start Time", "End Time", "Footage Filename", "Source Platform"])
            for scene in payload.scenes:
                fname = ""
                platform = ""
                if scene.broll:
                    fname = f"Scene_{scene.scene_number:02d}_{os.path.basename(scene.broll.filename or 'video.mp4')}"
                    if not fname.lower().endswith(".mp4"):
                        fname += ".mp4"
                    platform = scene.broll.platform or "Pexels"
                writer.writerow([scene.scene_number, scene.script_text, scene.start_time, scene.end_time, fname, platform])
                
        # Write Subtitles SRT
        srt_content = ""
        for i, scene in enumerate(payload.scenes):
            start_tc = to_srt_timecode(scene.start_time)
            end_tc = to_srt_timecode(scene.end_time)
            srt_content += f"{i+1}\n{start_tc} --> {end_tc}\n{scene.script_text}\n\n"
            
        srt_dest_dir = subs_dir if (is_premiere or is_capcut) else project_root
        srt_filepath = os.path.join(srt_dest_dir, "subtitles.srt")
        with open(srt_filepath, "w", encoding="utf-8") as f:
            f.write(srt_content)
            
        # Write Script Text
        full_script = "\n\n".join([f"Scene {s.scene_number} ({s.start_time}s - {s.end_time}s):\n{s.script_text}" for s in payload.scenes])
        script_dest_dir = script_dir if is_premiere else project_root
        script_filepath = os.path.join(script_dest_dir, "Script.txt")
        with open(script_filepath, "w", encoding="utf-8") as f:
            f.write(full_script)
            
        # Write EDL
        if not is_capcut:
            edl_content = f"TITLE: {payload.project_name}\nFCM: NON-DROP FRAME\n\n"
            for i, scene in enumerate(payload.scenes):
                if not scene.broll:
                    continue
                start_edl = to_edl_timecode(scene.start_time)
                end_edl = to_edl_timecode(scene.end_time)
                clip_duration = scene.end_time - scene.start_time
                clip_end_edl = to_edl_timecode(clip_duration)
                
                scene_idx = f"{i+1:03d}"
                fname = f"Scene_{scene.scene_number:02d}_{os.path.basename(scene.broll.filename or 'video.mp4')}"
                if not fname.lower().endswith(".mp4"):
                    fname += ".mp4"
                
                edl_content += f"{scene_idx}  AX       V     C        00:00:00:00 {clip_end_edl} {start_edl} {end_edl}\n"
                edl_content += f"* FROM CLIP NAME: {fname}\n\n"
                
            edl_filepath = os.path.join(project_root, "Timeline.edl")
            with open(edl_filepath, "w", encoding="utf-8") as f:
                f.write(edl_content)
                
        # Write Guide
        guide_filepath = os.path.join(project_root, "Premiere_Import_Guide.txt" if is_premiere else "CapCut_Import_Guide.txt" if is_capcut else "DaVinci_Resolve_Import_Guide.txt" if is_resolve else "Final_Cut_Import_Guide.txt")
        if is_premiere:
            guide_content = (
                f"Import Guide for {payload.project_name} in Adobe Premiere Pro\n"
                "==========================================================\n\n"
                "1. Open Premiere Pro and create a new project.\n"
                "2. Go to File > Import and select the 'Footage/' folder to load all scenes.\n"
                "3. Go to File > Import and choose 'Timeline.edl' to construct the cut directly.\n"
                "4. Drag the 'Subtitles/subtitles.srt' file onto a video track to create subtitle captions.\n"
                "5. Use 'Timeline.csv' to inspect script lines and keywords for each clip.\n"
            )
        elif is_capcut:
            guide_content = (
                f"Import Guide for {payload.project_name} in CapCut\n"
                "================================================\n\n"
                "1. Open CapCut and create a new project.\n"
                "2. Import all stock clips inside the 'Clips/' folder.\n"
                "3. Since clips are numbered sequentially (Scene_01, Scene_02...), sort them by name\n"
                "   and drag them in order onto your video track.\n"
                "4. Import 'Subtitles/subtitles.srt' under the Text > Local Captions tab to load script text.\n"
                "5. Cross-reference voiceover text using 'Clip_Order.csv'.\n"
            )
        else:
            guide_content = (
                f"Import Guide for {payload.project_name} in DaVinci Resolve / Final Cut\n"
                "======================================================================\n\n"
                "1. Create a new project.\n"
                "2. Import all media inside the 'Footage/' directory into the Media Pool / Event Library.\n"
                "3. Go to File > Import Timeline > Pre-conformed EDL... and select 'Timeline.edl'.\n"
                "4. Import 'subtitles.srt' to add subtitle elements onto the timeline.\n"
            )
            
        with open(guide_filepath, "w", encoding="utf-8") as f:
            f.write(guide_content)
            
        # ZIP packaging
        zip_filename = f"{payload.project_name}_broll_project.zip"
        zip_filepath = os.path.join(download_dir, zip_filename)
        
        with zipfile.ZipFile(zip_filepath, 'w', zipfile.ZIP_DEFLATED) as zipf:
            for root, dirs, files in os.walk(project_root):
                for file in files:
                    file_path = os.path.join(root, file)
                    arcname = os.path.relpath(file_path, project_temp_dir)
                    zipf.write(file_path, arcname)
                    
        shutil.rmtree(project_temp_dir, ignore_errors=True)
        
        settings = history.get_settings()
        stored_password = settings.get("password", "nebula123")
        token_hash = hashlib.sha256(stored_password.encode()).hexdigest()
        
        return {
            "status": "success",
            "download_url": f"/api/downloads/projects/{zip_filename}?token={token_hash}",
            "filename": zip_filename
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

# Stock APIs Proxy Routes to bypass CORS
@app.get("/api-pexels/{path:path}")
async def proxy_pexels(path: str, request: Request, auth: None = Depends(check_auth)):
    auth_key = request.headers.get("authorization")
    headers = {}
    if auth_key:
        headers["Authorization"] = auth_key
        
    url = f"https://api.pexels.com/{path}"
    params = dict(request.query_params)
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, headers=headers, params=params)
        return Response(content=response.content, status_code=response.status_code, media_type=response.headers.get("content-type"))

@app.get("/api-pixabay/{path:path}")
async def proxy_pixabay(path: str, request: Request, auth: None = Depends(check_auth)):
    headers = dict(request.headers)
    headers.pop("host", None)
    
    url = f"https://pixabay.com/{path}"
    params = dict(request.query_params)
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, headers=headers, params=params)
        return Response(content=response.content, status_code=response.status_code, media_type=response.headers.get("content-type"))

@app.get("/api-unsplash/{path:path}")
async def proxy_unsplash(path: str, request: Request, auth: None = Depends(check_auth)):
    headers = dict(request.headers)
    headers.pop("host", None)
    
    url = f"https://api.unsplash.com/{path}"
    params = dict(request.query_params)
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, headers=headers, params=params)
        return Response(content=response.content, status_code=response.status_code, media_type=response.headers.get("content-type"))

@app.post("/api-openrouter/chat/completions")
async def proxy_openrouter(request: Request, auth: None = Depends(check_auth)):
    try:
        auth_header = request.headers.get("Authorization")
        if not auth_header:
            settings = history.get_settings()
            api_key = settings.get("openrouter_api_key", "")
            if api_key:
                auth_header = f"Bearer {api_key}"
                
        if not auth_header:
            raise HTTPException(status_code=400, detail="Missing Authentication header")
            
        body = await request.json()
        
        headers = {
            "Content-Type": "application/json",
            "Authorization": auth_header,
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "schoolsit.pk"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers=headers,
                json=body,
                timeout=60.0
            )
            return Response(content=response.content, status_code=response.status_code, media_type=response.headers.get("content-type"))
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# WebSocket Progress Connection
@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Just keep the connection alive, we only send updates down to client
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        manager.disconnect(websocket)

# Mount frontend built files (Vite output folder 'dist')
def get_frontend_path():
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS) / "frontend" / "dist"
    return Path(__file__).parent.parent / "frontend" / "dist"

frontend_path = get_frontend_path()
if frontend_path.exists():
    app.mount("/", StaticFiles(directory=str(frontend_path), html=True), name="static")
else:
    @app.get("/")
    def index_fallback():
        return {
            "message": "Video Multidownloader API is running.",
            "note": "Frontend files not found. Build the frontend using 'npm run build' inside the frontend directory."
        }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=os.environ.get("HOST", "0.0.0.0"),
        port=int(os.environ.get("PORT", "8000")),
        log_level="info",
    )
