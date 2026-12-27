
import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, VolumeX } from "lucide-react";

const RAMP = "ILOVEYOU";

type Props = {
  file: File;
};

export default function AsciiVideo({ file }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const url = URL.createObjectURL(file);
    video.src = url;
    video.load();

    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d", {
      alpha: false,
      willReadFrequently: true,
    });

    if (!ctx) return;

    const sampleCanvas = document.createElement("canvas");
    const sampleCtx = sampleCanvas.getContext("2d", {
      willReadFrequently: true,
    });

    if (!sampleCtx) return;

    let animationId = 0;
    let lastRender = 0;

    function render(time: number) {
      animationId = requestAnimationFrame(render);

      if (!video || !ctx || !canvas || !sampleCtx) return;
      if (video.readyState < 2) return;

      if (time - lastRender < 1000 / 24) return;
      lastRender = time;

      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const canvasWidth = Math.floor(width * dpr);
      const canvasHeight = Math.floor(height * dpr);

      if (
        canvas.width !== canvasWidth ||
        canvas.height !== canvasHeight
      ) {
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
      }

      const fontSize = 11 * dpr;
      const cellWidth = fontSize * 0.62;
      const cellHeight = fontSize * 1.15;

      const columns = Math.ceil(canvasWidth / cellWidth);
      const rows = Math.ceil(canvasHeight / cellHeight);

      if (
        sampleCanvas.width !== columns ||
        sampleCanvas.height !== rows
      ) {
        sampleCanvas.width = columns;
        sampleCanvas.height = rows;
      }

      // Preserve the complete original video frame.
      const videoRatio = video.videoWidth / video.videoHeight;
      const sampleRatio = columns / rows;

      let drawWidth = columns;
      let drawHeight = rows;
      let offsetX = 0;
      let offsetY = 0;

      if (videoRatio > sampleRatio) {
        drawHeight = columns / videoRatio;
        offsetY = (rows - drawHeight) / 2;
      } else {
        drawWidth = rows * videoRatio;
        offsetX = (columns - drawWidth) / 2;
      }

      sampleCtx.fillStyle = "#030306";
      sampleCtx.fillRect(0, 0, columns, rows);

      sampleCtx.drawImage(
        video,
        offsetX,
        offsetY,
        drawWidth,
        drawHeight
      );

      const image = sampleCtx.getImageData(
        0,
        0,
        columns,
        rows
      );

      const pixels = image.data;

      ctx.fillStyle = "#030306";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textBaseline = "top";

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          const index = (y * columns + x) * 4;

          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          const alpha = pixels[index + 3];

          if (alpha < 10) continue;

          const brightness =
            (red * 0.299 +
              green * 0.587 +
              blue * 0.114) / 255;

          if (brightness < 0.025) continue;

          // Repeat I LOVE YOU in a fixed spatial sequence.
          const character =
            RAMP[(y * columns + x) % RAMP.length];

          const color = `rgb(${red},${green},${blue})`;

          const px = x * cellWidth;
          const py = y * cellHeight;

          // Soft colour-matched character glow.
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 7 * dpr * brightness;
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.85 + brightness * 0.15;

          ctx.fillText(character, px, py);

          ctx.restore();
        }
      }
    }

    animationId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animationId);
  }, [file]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => setPlaying(false));
    } else {
      video.pause();
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function seek(value: number) {
    const video = videoRef.current;
    if (!video || !duration) return;

    video.currentTime = (value / 100) * duration;
    setProgress(value);
  }

  return (
    <section className="ascii-stage">
      <video
        ref={videoRef}
        className="source-video"
        playsInline
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(event) =>
          setDuration(event.currentTarget.duration)
        }
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (video.duration) {
            setProgress(
              (video.currentTime / video.duration) * 100
            );
          }
        }}
        onEnded={() => setPlaying(false)}
      />

      <canvas ref={canvasRef} className="ascii-canvas" />

      <div className="ascii-controls">
        <button onClick={togglePlayback} aria-label="Play or pause">
          {playing ? <Pause size={19} /> : <Play size={19} />}
        </button>

        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          value={progress}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label="Seek video"
        />

        <button onClick={toggleMute} aria-label="Mute or unmute">
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
      </div>
    </section>
  );
}
