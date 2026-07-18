import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize, Film, Sparkles, Loader2 } from 'lucide-react';

export default function VideoPreview({ 
  scenes, 
  activeSceneIndex, 
  setActiveSceneIndex, 
  audioUrl, 
  totalDuration, 
  currentTime, 
  setCurrentTime, 
  isPlaying, 
  setIsPlaying 
}) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const requestRef = useRef(null);
  const previousTimeRef = useRef(null);
  
  const [muted, setMuted] = useState(true); // default B-roll to muted
  const [audioMuted, setAudioMuted] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const recorderRef = useRef(null);
  const canvasRef = useRef(null);
  const activeScene = scenes[activeSceneIndex];

  // Canvas drawing loop during rendering
  useEffect(() => {
    if (!isRendering) return;

    let animId;
    
    const drawFrame = () => {
      if (!isRendering) return;
      
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw B-roll media (video or image)
      if (activeScene?.broll?.previewUrl) {
        const isImg = activeScene.broll.type === 'image' || activeScene.broll.source === 'unsplash';
        if (isImg) {
          const imgEl = document.querySelector('.preview-video-element');
          if (imgEl) {
            ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
          }
        } else {
          if (videoRef.current) {
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          }
        }
      } else {
        ctx.fillStyle = '#030014';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 2. Draw Subtitles
      if (activeScene?.text) {
        ctx.font = 'bold 32px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        const text = activeScene.text;
        const metrics = ctx.measureText(text);
        const paddingX = 24;
        const paddingY = 12;
        const boxWidth = Math.min(metrics.width + paddingX * 2, canvas.width - 80);
        const boxHeight = 56;
        const boxX = (canvas.width - boxWidth) / 2;
        const boxY = canvas.height - 110;

        ctx.fillStyle = 'rgba(3, 0, 20, 0.85)';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 10);
        } else {
          ctx.rect(boxX, boxY, boxWidth, boxHeight);
        }
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, canvas.width / 2, boxY + boxHeight - 16, boxWidth - 32);
      }

      // 3. Update progress
      const progress = Math.min(Math.round((currentTime / totalDuration) * 100), 100);
      setRenderProgress(progress);

      // Check if finished
      if (currentTime >= totalDuration - 0.1) {
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          recorderRef.current.stop();
        }
      } else {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    animId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isRendering, activeSceneIndex, currentTime, totalDuration]);

  const startRendering = () => {
    if (scenes.length === 0) return;
    setIsPlaying(false);
    setIsRendering(true);
    setRenderProgress(0);
    setCurrentTime(0);
    
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }

    setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      canvasRef.current = canvas;

      const videoStream = canvas.captureStream(30); // 30 FPS
      let audioTracks = [];

      if (audioUrl && audioRef.current) {
        try {
          const audioStream = audioRef.current.captureStream ? audioRef.current.captureStream() : audioRef.current.mozCaptureStream ? audioRef.current.mozCaptureStream() : null;
          if (audioStream) {
            audioTracks = audioStream.getAudioTracks();
          }
        } catch (e) {
          console.error("Failed to capture audio stream:", e);
        }
      }

      const combinedStream = new MediaStream([...videoStream.getVideoTracks(), ...audioTracks]);
      
      let recorder;
      const options = { mimeType: 'video/webm;codecs=vp9,opus' };
      try {
        recorder = new MediaRecorder(combinedStream, options);
      } catch (e) {
        console.warn("VP9 not supported, falling back to default webm");
        try {
          recorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm' });
        } catch (err2) {
          recorder = new MediaRecorder(combinedStream);
        }
      }

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'broll_final_video.webm';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setIsRendering(false);
        setIsPlaying(false);
        setCurrentTime(0);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
        }
      };

      recorder.start();
      setIsPlaying(true);
      recorderRef.current = recorder;
    }, 500);
  };
  const animate = (time) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = (time - previousTimeRef.current) / 1000;
      
      setCurrentTime(prevTime => {
        let newTime = prevTime + deltaTime;
        if (newTime >= totalDuration) {
          setIsPlaying(false);
          newTime = 0;
        }
        return newTime;
      });
    }
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  };

  // Handle playing state changes
  useEffect(() => {
    if (isPlaying) {
      if (audioUrl && audioRef.current) {
        audioRef.current.play().catch(err => console.error("Audio playback error:", err));
      } else {
        // Use animation frame loop only if no audio track exists (which acts as master clock)
        previousTimeRef.current = undefined;
        requestRef.current = requestAnimationFrame(animate);
      }
      
      if (videoRef.current && activeScene?.broll?.previewUrl && activeScene?.broll?.type !== 'image') {
        videoRef.current.play().catch(e => console.log("Video auto play prevented"));
      }
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, audioUrl, activeSceneIndex]);

  // Master Clock: Sync timeline time with Audio playback
  const handleAudioTimeUpdate = () => {
    if (audioRef.current && isPlaying) {
      const cur = audioRef.current.currentTime;
      setCurrentTime(cur);
      
      if (cur >= totalDuration) {
        setIsPlaying(false);
        setCurrentTime(0);
        audioRef.current.currentTime = 0;
      }
    }
  };

  // Sync B-Roll Video when time advances (switching scenes or tracking relative offset)
  useEffect(() => {
    // 1. Find which scene matches the currentTime
    const matchedSceneIndex = scenes.findIndex(
      s => currentTime >= s.start_time && currentTime <= s.end_time
    );

    if (matchedSceneIndex !== -1 && matchedSceneIndex !== activeSceneIndex) {
      setActiveSceneIndex(matchedSceneIndex);
    }

    // 2. Adjust video relative position
    const isImage = activeScene?.broll?.type === 'image' || activeScene?.broll?.source === 'unsplash';
    if (videoRef.current && activeScene?.broll?.previewUrl && !isImage) {
      const relativeTime = currentTime - activeScene.start_time;
      // Loop video relative to the scene length if the video is shorter than the scene
      const videoDuration = videoRef.current.duration || activeScene.broll.duration || 5;
      const targetVideoTime = relativeTime % videoDuration;

      // Sync video currentTime if drift is significant (> 0.5s)
      if (Math.abs(videoRef.current.currentTime - targetVideoTime) > 0.5) {
        videoRef.current.currentTime = targetVideoTime;
      }

      // Keep playing if it should be playing
      if (isPlaying && videoRef.current.paused) {
        videoRef.current.play().catch(e => {});
      }
    }
  }, [currentTime, scenes, activeSceneIndex, isPlaying]);

  // Toggle playback
  const togglePlay = () => {
    if (scenes.length === 0 || isRendering) return;
    setIsPlaying(!isPlaying);
  };

  // Reset timeline
  const resetPlayback = () => {
    if (isRendering) return;
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  };

  // Progress bar interaction
  const handleProgressBarClick = (e) => {
    if (scenes.length === 0 || isRendering) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const targetTime = percentage * totalDuration;
    
    setCurrentTime(targetTime);
    if (audioRef.current) {
      audioRef.current.currentTime = targetTime;
    }
  };

  // Format time display (mm:ss.S)
  const formatTime = (time) => {
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 10);
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${ms}`;
  };

  return (
    <div className="main-player">
      <div className="preview-monitor glass-panel flex-center" style={{ flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
        {activeScene?.broll?.previewUrl ? (
          (activeScene.broll.type === 'image' || activeScene.broll.source === 'unsplash') ? (
            <img
              src={activeScene.broll.previewUrl}
              alt=""
              className="preview-video-element"
              style={{ objectFit: 'cover', width: '100%', height: '100%' }}
              crossOrigin="anonymous"
            />
          ) : (
            <video
              ref={videoRef}
              src={activeScene.broll.previewUrl}
              className="preview-video-element"
              loop
              muted={muted}
              playsInline
              crossOrigin="anonymous"
            />
          )
        ) : (
          <div className="flex-center" style={{ flexDirection: 'column', gap: '16px', color: 'var(--text-muted)', width: '100%', height: '100%', padding: '40px', background: '#090815' }}>
            <Film size={48} className="text-secondary" />
            <div className="text-center">
              <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {activeScene ? `No B-Roll Assigned for Scene ${activeScene.scene_number}` : 'No Storyboard Active'}
              </p>
              <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>
                {activeScene 
                  ? `Search stock footage for "${activeScene.search_query}" in the right panel.`
                  : 'Submit a script in the left panel to begin editing.'}
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Voiceover Subtitle Overlay */}
        {isPlaying && activeScene && !isRendering && (
          <div className="preview-overlay-text">
            {activeScene.text}
          </div>
        )}

        {/* Rendering glassmorphism loading overlay */}
        {isRendering && (
          <div className="flex-center" style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(3, 0, 20, 0.95)',
            zIndex: 10,
            flexDirection: 'column',
            gap: '16px',
            backdropFilter: 'blur(8px)',
            borderRadius: '12px'
          }}>
            <Loader2 size={48} className="animate-spin text-secondary" style={{ animation: 'spin 1.5s linear infinite', color: 'var(--secondary)' }} />
            <div style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
              Rendering Final Video...
            </div>
            <div style={{ width: '80%', height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                width: `${renderProgress}%`,
                background: 'linear-gradient(to right, var(--secondary), var(--primary))',
                borderRadius: '4px',
                transition: 'width 0.1s linear'
              }} />
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {renderProgress}% Complete • Baking Subtitles & Voiceover
            </div>
          </div>
        )}
      </div>

      {/* Audio Element for voiceover track */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleAudioTimeUpdate}
          muted={audioMuted}
        />
      )}

      {/* Monitor Controls */}
      <div className="glass-card" style={{ width: '100%', maxWidth: '800px', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Progress Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{formatTime(currentTime)}</span>
          <div 
            onClick={handleProgressBarClick}
            style={{ 
              flexGrow: 1, 
              height: '8px', 
              background: 'rgba(255,255,255,0.05)', 
              borderRadius: '4px', 
              position: 'relative', 
              cursor: 'pointer',
              overflow: 'hidden'
            }}
          >
            <div 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                bottom: 0, 
                width: `${(currentTime / totalDuration) * 100}%`, 
                background: 'linear-gradient(to right, var(--primary), var(--secondary))',
                borderRadius: '4px'
              }}
            />
          </div>
          <span style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{formatTime(totalDuration)}</span>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary flex-center btn-icon" onClick={resetPlayback} title="Restart playback">
              <RotateCcw size={16} />
            </button>
            <button 
              className="btn btn-primary flex-center" 
              style={{ width: '48px', height: '40px', padding: 0, borderRadius: '50%' }}
              onClick={togglePlay}
              disabled={scenes.length === 0}
            >
              {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" style={{ marginLeft: '2px' }} />}
            </button>
          </div>

          <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
            {activeScene ? `Scene ${activeScene.scene_number} of ${scenes.length}` : 'Ready'}
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {scenes.length > 0 && (
              <button 
                className="btn btn-primary flex-center" 
                style={{ padding: '0 16px', height: '40px', background: 'linear-gradient(135deg, var(--secondary), var(--primary))', border: 'none', color: '#000', fontWeight: 600 }}
                onClick={startRendering}
                disabled={isRendering}
              >
                <Sparkles size={16} style={{ marginRight: '6px' }} />
                {isRendering ? `Rendering ${renderProgress}%` : 'Compile Video'}
              </button>
            )}

            {/* Master voiceover audio mute (if audio exists) */}
            {audioUrl && (
              <button 
                className="btn btn-secondary flex-center btn-icon" 
                onClick={() => setAudioMuted(!audioMuted)} 
                title={audioMuted ? "Unmute Voiceover" : "Mute Voiceover"}
              >
                {audioMuted ? <VolumeX size={16} style={{ color: 'var(--danger)' }} /> : <Volume2 size={16} />}
              </button>
            )}

            {/* B-roll video clip audio mute */}
            {activeScene?.broll?.previewUrl && (
              <button 
                className="btn btn-secondary flex-center btn-icon" 
                onClick={() => setMuted(!muted)} 
                title={muted ? "Unmute B-Roll Sound" : "Mute B-Roll Sound"}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} style={{ color: 'var(--secondary)' }} />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
