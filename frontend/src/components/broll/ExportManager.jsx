import React, { useState } from 'react';
import { Download, FileCode, Check, Copy, Code, Terminal, FileJson, AlertCircle } from 'lucide-react';

export default function ExportManager({ scenes, audioFile }) {
  const [copied, setCopied] = useState(false);

  const getManifestJSON = () => {
    return JSON.stringify({
      voiceover: audioFile ? { name: audioFile.name, duration: audioFile.duration } : null,
      scenes: scenes.map(s => ({
        scene_number: s.scene_number,
        start_time: s.start_time,
        end_time: s.end_time,
        text: s.text,
        search_query: s.search_query,
        broll_url: s.broll ? s.broll.downloadUrl : null,
        broll_source: s.broll ? s.broll.source : null,
        broll_page: s.broll ? s.broll.url : null
      }))
    }, null, 2);
  };

  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(getManifestJSON());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "broll_edit_manifest.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Generate python stitching script that uses moviepy to build the final video!
  const getPythonScript = () => {
    const videoClipsCode = scenes
      .map((s, idx) => {
        if (!s.broll) return `    # Scene ${idx+1}: No B-roll selected, skipping or add placeholder.`;
        const duration = s.end_time - s.start_time;
        const isImg = s.broll.type === 'image' || s.broll.source === 'unsplash';
        if (isImg) {
          return `    # Scene ${idx+1} (Image): ${s.search_query.replace(/"/g, '\\"')}
    print("Downloading Image B-Roll for Scene ${idx+1}...")
    broll_path = download_file("${s.broll.downloadUrl}", "broll_${idx+1}.jpg")
    clip = ImageClip(broll_path).set_duration(${duration})
    clips.append(clip)`;
        }
        return `    # Scene ${idx+1} (Video): ${s.search_query.replace(/"/g, '\\"')}
    print("Downloading Video B-Roll for Scene ${idx+1}...")
    broll_path = download_file("${s.broll.downloadUrl}", "broll_${idx+1}.mp4")
    clip = VideoFileClip(broll_path)
    
    # Trim clip if it exceeds the scene length, loop or stretch if it is too short
    if clip.duration < ${duration}:
        # If the video is shorter than the scene, loop it
        clip = loop(clip, duration=${duration})
    else:
        # Otherwise, trim to matching scene duration
        clip = clip.subclip(0, ${duration})
        
    clips.append(clip)`;
      })
      .join('\n\n');

    return `import os
import urllib.request
from moviepy.editor import VideoFileClip, concatenate_videoclips, AudioFileClip, ImageClip
from moviepy.video.fx.all import loop

# Configured B-Roll Clips and Timestamps
def download_file(url, filename):
    folder = "downloaded_assets"
    if not os.path.exists(folder):
        os.makedirs(folder)
    filepath = os.path.join(folder, filename)
    if not os.path.exists(filepath):
        headers = {'User-Agent': 'Mozilla/5.0'}
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as response, open(filepath, 'wb') as out_file:
            out_file.write(response.read())
    return filepath

def main():
    clips = []
    
    print("Processing storyboard scenes...")
${videoClipsCode}
    
    if not clips:
        print("Error: No B-roll clips download URLs available.")
        return
        
    print("Concatenating B-roll clips...")
    final_video = concatenate_videoclips(clips, method="compose")
    
    # Attach audio voiceover if exists
    voiceover_path = "${audioFile ? audioFile.name : ''}"
    if voiceover_path and os.path.exists(voiceover_path):
        print(f"Attaching voiceover: {voiceover_path}")
        audio_clip = AudioFileClip(voiceover_path)
        final_video = final_video.set_audio(audio_clip)
    else:
        print("Note: No local audio voiceover file merged. You can place your audio file in the folder and re-run.")

    output_name = "broll_final_video.mp4"
    print(f"Rendering final output to: {output_name}...")
    final_video.write_videofile(
        output_name, 
        fps=24, 
        codec="libx264", 
        audio_codec="aac" if voiceover_path else None
    )
    print("Stitching complete! Enjoy your finished video.")

if __name__ == "__main__":
    print("AI B-Roll Editor - Video Stitching Engine")
    print("Make sure to install moviepy: 'pip install moviepy'")
    main()
`;
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(getPythonScript());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadScript = () => {
    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(getPythonScript());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "stitch_video.py");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getShellCommands = () => {
    return scenes
      .map((s, idx) => {
        if (!s.broll) return `# Scene ${idx+1}: No B-roll URL`;
        return `curl -L -o "scene_${idx+1}.mp4" "${s.broll.downloadUrl}"`;
      })
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyCommands = () => {
    navigator.clipboard.writeText(getShellCommands());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Find scenes missing B-roll
  const missingCount = scenes.filter(s => !s.broll).length;

  return (
    <div className="glass-panel" style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Download className="text-primary" size={20} /> Export Project
      </h3>

      {scenes.length === 0 ? (
        <div className="empty-state" style={{ border: 'none' }}>
          <Download size={36} />
          <p style={{ fontWeight: 600, marginTop: '10px' }}>Nothing to export</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Generate a storyboard and assign B-roll clips first.
          </p>
        </div>
      ) : (
        <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {missingCount > 0 && (
            <div className="glass-card" style={{ padding: '12px', borderColor: 'rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.05)', fontSize: '0.75rem', display: 'flex', gap: '8px', color: 'var(--warning)' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>Warning: {missingCount} scenes are missing assigned B-roll footage.</span>
            </div>
          )}

          {/* Export JSON */}
          <div className="glass-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileJson size={16} className="text-primary" /> Storyboard Manifest JSON
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Download project data containing transcript segments, timestamps, and download links.
            </p>
            <button className="btn btn-secondary flex-center" style={{ width: '100%', fontSize: '0.8rem' }} onClick={handleDownloadJSON}>
              <Download size={14} /> Download Manifest
            </button>
          </div>

          {/* Export python script */}
          <div className="glass-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileCode size={16} className="text-secondary" /> Python moviepy Stitcher
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Download a python script that automatically downloads selected clips and stitches them locally with FFmpeg/MoviePy.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-primary flex-center" style={{ flex: 1, fontSize: '0.8rem' }} onClick={handleDownloadScript}>
                <Download size={14} /> Script File
              </button>
              <button className="btn btn-secondary flex-center" style={{ flex: 1, fontSize: '0.8rem' }} onClick={handleCopyScript}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy Code'}
              </button>
            </div>
          </div>

          {/* Export command line scripts */}
          <div className="glass-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Terminal size={16} style={{ color: 'var(--accent-pink)' }} /> cURL / Wget Downloader
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Copy terminal shell commands to download all B-roll video files in batch.
            </p>
            <button className="btn btn-secondary flex-center" style={{ width: '100%', fontSize: '0.8rem' }} onClick={handleCopyCommands}>
              {copied ? <Check size={14} /> : <Copy size={14} />} Copy cURL Commands
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
