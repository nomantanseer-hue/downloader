import os
import sys
import threading
import asyncio
import uuid
import subprocess
from pathlib import Path
import yt_dlp
from history import get_settings, update_download_status, add_download
from websocket import send_progress_update
from typing import Optional, List, Dict, Any

# Store active download threads and cancel events
active_threads = {}
cancel_events = {}

class DownloadCancelled(Exception):
    pass

def get_ffmpeg_path():
    # If running as PyInstaller bundle
    if getattr(sys, 'frozen', False):
        base_path = sys._MEIPASS
    else:
        base_path = os.path.dirname(os.path.abspath(__file__))
        
    bin_path = os.path.join(base_path, 'bin')
    ffmpeg_exe = os.path.join(bin_path, 'ffmpeg.exe')
    if os.path.exists(ffmpeg_exe):
        try:
            result = subprocess.run(
                [ffmpeg_exe, '-version'],
                capture_output=True,
                timeout=5,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0,
            )
            if result.returncode == 0:
                return bin_path
        except (OSError, subprocess.SubprocessError):
            pass
    return None

def get_ytdl_options(download_dir, format_selection, progress_hook):
    """
    Configure yt-dlp options based on user selections
    """
    # Create directory if it doesn't exist
    os.makedirs(download_dir, exist_ok=True)
    
    opts = {
        'outtmpl': os.path.join(download_dir, '%(title)s.%(ext)s'),
        'progress_hooks': [progress_hook],
        'quiet': True,
        'no_warnings': True,
        'nocheckcertificate': True,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://www.google.com/',
        }
    }
    
    # Configure ffmpeg path if it exists locally
    ffmpeg_dir = get_ffmpeg_path()
    if ffmpeg_dir:
        opts['ffmpeg_location'] = ffmpeg_dir
    
    # Prefer separate high-quality streams when FFmpeg can merge them. If it is
    # unavailable, select a progressive stream containing both video and audio.
    if format_selection == 'best':
        opts['format'] = 'bestvideo+bestaudio/best' if ffmpeg_dir else 'best[vcodec!=none][acodec!=none]/best'
    elif format_selection in ('1080p', '720p', '480p', '360p'):
        height = format_selection[:-1]
        opts['format'] = (
            f'bestvideo[height<={height}]+bestaudio/best[height<={height}]'
            if ffmpeg_dir else
            f'best[height<={height}][vcodec!=none][acodec!=none]/best[vcodec!=none][acodec!=none]'
        )
    elif format_selection == 'mp3':
        opts['format'] = 'bestaudio/best'
        opts['postprocessors'] = [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }]
    elif format_selection == 'm4a':
        opts['format'] = 'bestaudio[ext=m4a]/best'
    else:
        # Fallback to default raw format code if provided
        opts['format'] = format_selection

    return opts

def extract_video_info(url: str):
    """
    Extracts metadata from a video URL without downloading it.
    """
    ydl_opts = {
        'extract_flat': True,
        'nocheckcertificate': True,
        'skip_download': True,
        'quiet': True,
        'no_warnings': True,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://www.google.com/',
        }
    }
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        try:
            info = ydl.extract_info(url, download=False)
        except Exception as e:
            raise Exception(f"Failed to fetch video information: {str(e)}")
            
    if not info:
        raise Exception("Could not retrieve video information.")
        
    # Check if it's a playlist
    if 'entries' in info:
        # It's a playlist
        entries = list(info['entries'])
        if len(entries) == 0:
            raise Exception("Playlist is empty.")
        # Return first item or playlist info
        playlist_title = info.get('title', 'Playlist')
        return {
            "is_playlist": True,
            "title": playlist_title,
            "entries_count": len(entries),
            "entries": [{
                "title": entry.get('title'),
                "url": entry.get('url') or f"https://www.youtube.com/watch?v={entry.get('id')}"
            } for entry in entries if entry]
        }
        
    # Standard single video
    # Get formats to let user select
    formats_ydl = info.get('formats', [])
    
    # Filter and find unique video resolutions
    resolutions = set()
    formats_list = []
    
    # Predefined quality targets we support
    available_qualities = {
        "best": "Best Quality (Auto)",
        "1080p": "Full HD (1080p)",
        "720p": "HD (720p)",
        "480p": "Medium (480p)",
        "360p": "Low (360p)",
        "mp3": "Audio Only (MP3 192kbps)",
        "m4a": "Audio Only (M4A)"
    }
    
    # Let's check what heights actually exist in the format list
    has_video = False
    for f in formats_ydl:
        height = f.get('height')
        if height:
            has_video = True
            resolutions.add(height)
            
    # Based on actual resolutions available, map the options
    final_formats = []
    
    if has_video:
        # Add audio options
        final_formats.append({"id": "mp3", "name": "Audio Only (MP3 192kbps)", "ext": "mp3"})
        final_formats.append({"id": "m4a", "name": "Audio Only (M4A)", "ext": "m4a"})
        
        # Add video options based on availability
        # We also offer 'best' always
        final_formats.append({"id": "best", "name": "Best Quality (Auto)", "ext": "mp4"})
        
        sorted_res = sorted(list(resolutions), reverse=True)
        for res in sorted_res:
            if res >= 2160:
                final_formats.append({"id": "best", "name": f"Ultra HD 4K ({res}p)", "ext": "mp4"})
            elif res >= 1440:
                final_formats.append({"id": "best", "name": f"Quad HD 2K ({res}p)", "ext": "mp4"})
            elif res >= 1080:
                if not any(f["id"] == "1080p" for f in final_formats):
                    final_formats.append({"id": "1080p", "name": "Full HD (1080p)", "ext": "mp4"})
            elif res >= 720:
                if not any(f["id"] == "720p" for f in final_formats):
                    final_formats.append({"id": "720p", "name": "HD (720p)", "ext": "mp4"})
            elif res >= 480:
                if not any(f["id"] == "480p" for f in final_formats):
                    final_formats.append({"id": "480p", "name": "Medium (480p)", "ext": "mp4"})
            elif res >= 360:
                if not any(f["id"] == "360p" for f in final_formats):
                    final_formats.append({"id": "360p", "name": "Low (360p)", "ext": "mp4"})
    else:
        # Just audio
        final_formats.append({"id": "mp3", "name": "Audio Only (MP3)", "ext": "mp3"})
        final_formats.append({"id": "m4a", "name": "Audio Only (M4A)", "ext": "m4a"})

    # Ensure format list is unique by ID
    seen_ids = set()
    unique_formats = []
    for f in final_formats:
        if f["id"] not in seen_ids:
            seen_ids.add(f["id"])
            unique_formats.append(f)

    # Resolve details
    duration = info.get('duration', 0)
    
    return {
        "is_playlist": False,
        "id": info.get('id'),
        "title": info.get('title'),
        "thumbnail": info.get('thumbnail'),
        "channel": info.get('uploader') or info.get('channel', 'Unknown'),
        "duration": duration,
        "formats": unique_formats,
        "url": url
    }

def run_download_thread(download_id, url, format_selection, download_dir, loop):
    """
    Executes yt-dlp download in a background thread.
    Updates database and broadcasts progress via WebSocket.
    """
    cancel_event = cancel_events[download_id]
    
    def progress_hook(d):
        if cancel_event.is_set():
            raise DownloadCancelled("Download cancelled by user")
            
        if d['status'] == 'downloading':
            total_bytes = d.get('total_bytes') or d.get('total_bytes_estimate') or 0
            downloaded_bytes = d.get('downloaded_bytes', 0)
            
            percent = 0.0
            if total_bytes > 0:
                percent = round((downloaded_bytes / total_bytes) * 100, 1)
            else:
                percent_str = d.get('_percent_str', '0%').strip().replace('%', '')
                try:
                    percent = float(percent_str)
                except:
                    percent = 0.0
                    
            speed = d.get('_speed_str', '0B/s').strip()
            eta = d.get('_eta_str', '00:00').strip()
            
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, percent, speed, eta, "downloading", downloaded_bytes, total_bytes),
                loop
            )
            
        elif d['status'] == 'finished':
            # Finished downloading, now converting/merging
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, 100.0, "0B/s", "00:00", "processing", 0, 0),
                loop
            )

    try:
        # Update status in DB
        update_download_status(download_id, "downloading")
        
        opts = get_ytdl_options(download_dir, format_selection, progress_hook)
        
        # Download
        with yt_dlp.YoutubeDL(opts) as ydl:
            # We first extract info to get the file path
            info = ydl.extract_info(url, download=True)
            
            # Find the actual filename written
            filepath = ydl.prepare_filename(info)
            # If it was converted (e.g. to MP3), the extension will be different
            if format_selection == 'mp3':
                filepath = os.path.splitext(filepath)[0] + '.mp3'
            elif format_selection == 'm4a':
                filepath = os.path.splitext(filepath)[0] + '.m4a'
                
            filesize = 0
            if os.path.exists(filepath):
                filesize = os.path.getsize(filepath)
                
            title = info.get('title', 'Downloaded Video')
            
            # DB update
            update_download_status(download_id, "completed", filepath=filepath, filesize=filesize)
            
            # Notify frontend success
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, 100.0, "0B/s", "00:00", "completed", filesize, filesize),
                loop
            )
            
    except DownloadCancelled as e:
        update_download_status(download_id, "cancelled", error=str(e))
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 0.0, "0B/s", "00:00", "cancelled", 0, 0),
            loop
        )
    except Exception as e:
        error_msg = str(e)
        update_download_status(download_id, "failed", error=error_msg)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 0.0, "0B/s", "00:00", "failed", 0, 0),
            loop
        )
    finally:
        # Clean up active threads
        active_threads.pop(download_id, None)
        cancel_events.pop(download_id, None)

def start_download(url: str, format_selection: str, video_details: dict, loop) -> str:
    """
    Saves download info in DB, creates a thread, and starts it.
    """
    download_id = str(uuid.uuid4())
    
    settings = get_settings()
    download_dir = settings.get("download_dir", str(Path.home() / "Downloads" / "Multidownloader"))
    
    # Map selection ID to a readable name
    format_names = {
        "best": "Best Quality (Auto)",
        "1080p": "Full HD (1080p)",
        "720p": "HD (720p)",
        "480p": "Medium (480p)",
        "360p": "Low (360p)",
        "mp3": "Audio Only (MP3)",
        "m4a": "Audio Only (M4A)"
    }
    format_name = format_names.get(format_selection, f"Format: {format_selection}")
    
    # Save to history db
    add_download(
        download_id=download_id,
        url=url,
        title=video_details.get("title", "Video Download"),
        thumbnail=video_details.get("thumbnail"),
        channel=video_details.get("channel", "Unknown"),
        duration=video_details.get("duration", 0),
        format_id=format_selection,
        format_name=format_name,
        status="queued"
    )
    
    # Setup cancellation trigger
    cancel_events[download_id] = threading.Event()
    
    # Start thread
    t = threading.Thread(
        target=run_download_thread,
        args=(download_id, url, format_selection, download_dir, loop),
        daemon=True
    )
    active_threads[download_id] = t
    t.start()
    
    return download_id

def cancel_download(download_id: str) -> bool:
    """
    Signals a download thread to stop.
    """
    if download_id in cancel_events:
        cancel_events[download_id].set()
        return True
    return False


# --- STUDIO MEDIA PROCESSING SUITE ---

import urllib.request
import shutil
import tempfile
import sys

def get_ffmpeg_binary():
    # If ffmpeg is bundled inside our bin directory, return its path
    bin_dir = get_ffmpeg_path()
    if bin_dir:
        return os.path.join(bin_dir, "ffmpeg.exe")
    return "ffmpeg" # Fallback to system path

def run_ffmpeg_command(args):
    """
    Executes an ffmpeg command line and checks for success.
    """
    ffmpeg_exe = get_ffmpeg_binary()
    cmd = [ffmpeg_exe] + args
    
    # Hide command window on Windows when running frozen
    startupinfo = None
    if sys.platform == 'win32':
        startupinfo = subprocess.STARTUPINFO()
        startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        
    result = subprocess.run(cmd, capture_output=True, text=True, startupinfo=startupinfo)
    if result.returncode != 0:
        raise Exception(f"FFmpeg Error: {result.stderr or result.stdout}")
    return result.stdout

def run_enhancement_thread(download_id, filepath, upscale, aspect_ratio, mode, speed, custom_ffmpeg, download_dir, loop):
    """
    Background worker that runs FFmpeg upscaling and aspect ratio conversion.
    """
    try:
        update_download_status(download_id, "downloading") # Reuse status
        
        if not os.path.exists(filepath):
            raise Exception("Source video file not found.")

        filename = os.path.basename(filepath)
        name, ext = os.path.splitext(filename)
        out_filename = f"{name}_enhanced_{uuid.uuid4().hex[:6]}{ext}"
        out_filepath = os.path.join(download_dir, out_filename)
        
        if custom_ffmpeg:
            import shlex
            args = shlex.split(custom_ffmpeg, posix=False)
            if args and args[0].lower() == "ffmpeg":
                args = args[1:]
            args = [arg.replace("INPUT_PLACEHOLDER", filepath).replace("OUTPUT_PLACEHOLDER", out_filepath) for arg in args]
        else:
            filters = []
            
            # 1. Apply Aspect Ratio cropping/padding
            if aspect_ratio and aspect_ratio != 'none':
                if aspect_ratio == '9:16':
                    if mode == 'crop':
                        filters.append("crop=w=min(iw\\,ih*9/16):h=min(ih\\,iw*16/9),scale=1080:1920")
                    else: # pad
                        filters.append("scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2")
                elif aspect_ratio == '1:1':
                    if mode == 'crop':
                        filters.append("crop=w=min(iw\\,ih):h=min(ih\\,iw),scale=1080:1080")
                    else: # pad
                        filters.append("scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2")
                elif aspect_ratio == '16:9':
                    if mode == 'crop':
                        filters.append("crop=w=min(iw\\,ih*16/9):h=min(ih\\,iw*9/16),scale=1920:1080")
                    else: # pad
                        filters.append("scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2")
                        
            # 2. Apply high-quality upscaling (if no aspect ratio filter was set or if we chain them)
            if upscale and upscale != 'none':
                scale_str = ""
                if upscale == 'scale_2x_reality':
                    scale_str = "scale=iw*2:-2:flags=lanczos,hqdn3d=1.5:1.5:6:6,unsharp=5:5:1.0:5:5:0.0"
                elif upscale == 'scale_4x_reality':
                    scale_str = "scale=iw*4:-2:flags=lanczos,hqdn3d=2.0:2.0:8:8,unsharp=7:7:1.2:7:7:0.0"
                elif upscale == 'scale_2x_anime':
                    scale_str = "scale=iw*2:-2:flags=bilinear,unsharp=3:3:0.4:3:3:0.0"
                elif upscale == 'scale_4x_anime':
                    scale_str = "scale=iw*4:-2:flags=bilinear,unsharp=5:5:0.6:5:5:0.0"
                elif upscale == 'scale_2x_portrait':
                    scale_str = "scale=iw*2:-2:flags=lanczos,smartblur=lr=1.5:ls=-0.3:lt=-3.0,unsharp=5:5:0.8:5:5:0.0"
                elif upscale == 'scale_4x_portrait':
                    scale_str = "scale=iw*4:-2:flags=lanczos,smartblur=lr=2.0:ls=-0.5:lt=-3.5,unsharp=7:7:1.0:7:7:0.0"
                elif upscale == '1080p':
                    scale_str = "scale=1920:1080:flags=lanczos"
                elif upscale == '4k':
                    scale_str = "scale=3840:2160:flags=lanczos"
                    
                if scale_str:
                    if filters:
                        filters.append(scale_str)
                    else:
                        filters.append(scale_str)
                        
            # 3. Apply Video Speed filter
            if speed and speed != "1.0":
                speed_val = float(speed)
                filters.append(f"setpts=PTS/{speed_val}")
                        
            # Build command args
            args = ["-i", filepath]
            if filters:
                args += ["-vf", ",".join(filters)]
                
            # Set code settings and output
            # Re-encode video
            args += ["-c:v", "libx264", "-preset", "medium", "-crf", "18"]
            
            if speed and speed != "1.0":
                speed_val = float(speed)
                args += ["-filter:a", f"atempo={speed_val}", "-c:a", "aac"]
            else:
                args += ["-c:a", "copy"]
                
            args += ["-y", out_filepath]
            
        # Run FFmpeg
        run_ffmpeg_command(args)
        
        filesize = os.path.getsize(out_filepath) if os.path.exists(out_filepath) else 0
        update_download_status(download_id, "completed", filepath=out_filepath, filesize=filesize)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 100.0, "0B/s", "00:00", "completed", filesize, filesize),
            loop
        )
        
    except Exception as e:
        error_msg = str(e)
        update_download_status(download_id, "failed", error=error_msg)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 0.0, "0B/s", "00:00", "failed", 0, 0),
            loop
        )

def run_watermark_thread(download_id, filepath, method, x, y, w, h, custom_ffmpeg, download_dir, loop):
    """
    Background worker that runs FFmpeg delogo or cropping to remove watermarks.
    """
    try:
        update_download_status(download_id, "downloading")
        
        if not os.path.exists(filepath):
            raise Exception("Source video file not found.")

        filename = os.path.basename(filepath)
        name, ext = os.path.splitext(filename)
        out_filename = f"{name}_dewatermarked_{uuid.uuid4().hex[:6]}{ext}"
        out_filepath = os.path.join(download_dir, out_filename)
        
        if custom_ffmpeg:
            import shlex
            args = shlex.split(custom_ffmpeg, posix=False)
            if args and args[0].lower() == "ffmpeg":
                args = args[1:]
            args = [arg.replace("INPUT_PLACEHOLDER", filepath).replace("OUTPUT_PLACEHOLDER", out_filepath) for arg in args]
        else:
            filter_str = ""
            if method == 'delogo':
                filter_str = f"delogo=x={x}:y={y}:w={w}:h={h}"
            elif method == 'crop':
                filter_str = f"crop=w={w}:h={h}:x={x}:y={y}"
            else:
                raise Exception(f"Unknown watermark removal method: {method}")
                
            args = ["-i", filepath, "-vf", filter_str, "-c:a", "copy", "-y", out_filepath]
            
        run_ffmpeg_command(args)
        
        filesize = os.path.getsize(out_filepath) if os.path.exists(out_filepath) else 0
        update_download_status(download_id, "completed", filepath=out_filepath, filesize=filesize)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 100.0, "0B/s", "00:00", "completed", filesize, filesize),
            loop
        )
        
    except Exception as e:
        error_msg = str(e)
        update_download_status(download_id, "failed", error=error_msg)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 0.0, "0B/s", "00:00", "failed", 0, 0),
            loop
        )

def run_broll_thread(download_id, title, scenes, audio_filepath, download_dir, loop):
    """
    Background worker that fetches stock assets, cuts scenes, stitches them together,
    mixes in audio voiceover, and exports the final B-roll clip.
    """
    temp_dir = tempfile.mkdtemp(prefix="broll_compile_")
    scene_clips = []
    
    try:
        update_download_status(download_id, "downloading")
        
        # 1. Download each scene asset
        num_scenes = len(scenes)
        for idx, scene in enumerate(scenes):
            broll = scene.get('broll')
            if not broll:
                continue
                
            download_url = broll.get('downloadUrl')
            if not download_url:
                continue
                
            # Notify progress
            percent = round((idx / num_scenes) * 40, 1) # First 40% is downloading
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, percent, "Downloading assets...", "00:00", "downloading", idx, num_scenes),
                loop
            )
            
            # Determine extension
            broll_source = broll.get('source', '')
            is_image = broll.get('type') == 'image' or broll_source == 'unsplash'
            ext = ".jpg" if is_image else ".mp4"
            local_filename = f"asset_{idx}{ext}"
            local_path = os.path.join(temp_dir, local_filename)
            
            # Download file
            headers = {'User-Agent': 'Mozilla/5.0'}
            req = urllib.request.Request(download_url, headers=headers)
            with urllib.request.urlopen(req) as response, open(local_path, 'wb') as out_file:
                out_file.write(response.read())
                
            # 2. Render subclip for this scene
            percent = 40 + round((idx / num_scenes) * 50, 1) # Next 50% is compiling scenes
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, percent, f"Compiling scene {idx+1}/{num_scenes}...", "00:00", "downloading", idx, num_scenes),
                loop
            )
            
            duration = scene.get('end_time', 5) - scene.get('start_time', 0)
            scene_output = os.path.join(temp_dir, f"scene_{idx}.mp4")
            
            # Generate FFmpeg command to standardize to 1920x1080, 30fps, strip audio
            if is_image:
                args = ["-loop", "1", "-i", local_path, "-t", str(duration), 
                        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2", 
                        "-r", "30", "-an", "-y", scene_output]
            else:
                args = ["-ss", "0", "-i", local_path, "-t", str(duration), 
                        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2", 
                        "-r", "30", "-an", "-y", scene_output]
            
            run_ffmpeg_command(args)
            scene_clips.append(scene_output)
            
        if not scene_clips:
            raise Exception("No valid scenes compiled.")
            
        # 3. Concatenate scenes
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 90.0, "Concatenating scenes...", "00:00", "processing", 0, 0),
            loop
        )
        
        concat_txt_path = os.path.join(temp_dir, "concat_list.txt")
        with open(concat_txt_path, "w") as f:
            for clip in scene_clips:
                f.write(f"file '{clip.replace(chr(92), '/')}'\n")
                
        concatenated_video = os.path.join(temp_dir, "concatenated.mp4")
        args = ["-f", "concat", "-safe", "0", "-i", concat_txt_path, "-c", "copy", "-y", concatenated_video]
        run_ffmpeg_command(args)
        
        # 4. Mix in audio voiceover if provided
        final_video_name = f"broll_{uuid.uuid4().hex[:6]}.mp4"
        final_video_path = os.path.join(download_dir, final_video_name)
        
        if audio_filepath and os.path.exists(audio_filepath):
            asyncio.run_coroutine_threadsafe(
                send_progress_update(download_id, 95.0, "Mixing voiceover audio...", "00:00", "processing", 0, 0),
                loop
            )
            # Mix voiceover, trim video length to audio length or keep shortest
            args = ["-i", concatenated_video, "-i", audio_filepath, 
                    "-c:v", "copy", "-c:a", "aac", "-shortest", "-y", final_video_path]
            run_ffmpeg_command(args)
        else:
            # Just copy the video
            shutil.copy2(concatenated_video, final_video_path)
            
        # 5. Done! Update DB and notify
        filesize = os.path.getsize(final_video_path) if os.path.exists(final_video_path) else 0
        update_download_status(download_id, "completed", filepath=final_video_path, filesize=filesize)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 100.0, "0B/s", "00:00", "completed", filesize, filesize),
            loop
        )
        
    except Exception as e:
        error_msg = str(e)
        update_download_status(download_id, "failed", error=error_msg)
        asyncio.run_coroutine_threadsafe(
            send_progress_update(download_id, 0.0, "0B/s", "00:00", "failed", 0, 0),
            loop
        )
    finally:
        # Cleanup temp directory
        try:
            shutil.rmtree(temp_dir)
        except:
            pass

# Interface functions to trigger from app.py
def start_enhancement(filepath: str, upscale: str, aspect_ratio: str, mode: str, speed: str, custom_ffmpeg: Optional[str], loop) -> str:
    download_id = str(uuid.uuid4())
    settings = get_settings()
    download_dir = settings.get("download_dir", str(Path.home() / "Downloads" / "Multidownloader"))
    
    # Save a record in DB
    title = f"Enhance: {os.path.basename(filepath)}"
    add_download(
        download_id=download_id,
        url=filepath,
        title=title,
        thumbnail=None,
        channel="Video Enhancer",
        duration=0,
        format_id=f"{upscale}/{aspect_ratio}",
        format_name=f"Upscale: {upscale}, Speed: {speed}x",
        status="queued"
    )
    
    t = threading.Thread(
        target=run_enhancement_thread,
        args=(download_id, filepath, upscale, aspect_ratio, mode, speed, custom_ffmpeg, download_dir, loop),
        daemon=True
    )
    t.start()
    return download_id

def start_watermark_removal(filepath: str, method: str, x: int, y: int, w: int, h: int, custom_ffmpeg: Optional[str], loop) -> str:
    download_id = str(uuid.uuid4())
    settings = get_settings()
    download_dir = settings.get("download_dir", str(Path.home() / "Downloads" / "Multidownloader"))
    
    title = f"Watermark: {os.path.basename(filepath)}"
    add_download(
        download_id=download_id,
        url=filepath,
        title=title,
        thumbnail=None,
        channel="Watermark Remover",
        duration=0,
        format_id=method,
        format_name=f"Method: {method} ({w}x{h})",
        status="queued"
    )
    
    t = threading.Thread(
        target=run_watermark_thread,
        args=(download_id, filepath, method, x, y, w, h, custom_ffmpeg, download_dir, loop),
        daemon=True
    )
    t.start()
    return download_id

def start_broll_compilation(title: str, scenes: list, audio_filepath: str, loop) -> str:
    download_id = str(uuid.uuid4())
    settings = get_settings()
    download_dir = settings.get("download_dir", str(Path.home() / "Downloads" / "Multidownloader"))
    
    add_download(
        download_id=download_id,
        url="broll-stitch",
        title=title or "B-Roll Storyboard",
        thumbnail=None,
        channel="B-Roll Creator",
        duration=0,
        format_id="mp4",
        format_name="Stitched Video (1080p)",
        status="queued"
    )
    
    t = threading.Thread(
        target=run_broll_thread,
        args=(download_id, title, scenes, audio_filepath, download_dir, loop),
        daemon=True
    )
    t.start()
    return download_id
