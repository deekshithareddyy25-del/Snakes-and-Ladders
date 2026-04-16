import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX } from 'lucide-react';

// --- Constants & Types ---
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const BOARD_SIZE = GRID_SIZE * CELL_SIZE;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const TRACKS = [
  { id: 1, title: 'Neon Drive (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Cyber City (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Digital Horizon (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

// --- Snake Game Component ---
const SnakeGame = ({ onScoreChange }: { onScoreChange: (score: number) => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 15, y: 15 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const currentDirRef = useRef<Direction>('RIGHT');
  const nextDirRef = useRef<Direction>('RIGHT');

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) });
    currentDirRef.current = 'RIGHT';
    nextDirRef.current = 'RIGHT';
    setGameOver(false);
    setScore(0);
    onScoreChange(0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (currentDirRef.current !== 'DOWN') nextDirRef.current = 'UP';
          break;
        case 'ArrowDown':
        case 's':
          if (currentDirRef.current !== 'UP') nextDirRef.current = 'DOWN';
          break;
        case 'ArrowLeft':
        case 'a':
          if (currentDirRef.current !== 'RIGHT') nextDirRef.current = 'LEFT';
          break;
        case 'ArrowRight':
        case 'd':
          if (currentDirRef.current !== 'LEFT') nextDirRef.current = 'RIGHT';
          break;
        case ' ':
          if (gameOver) {
            resetGame();
          } else {
            setIsPaused(p => !p);
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake((prev) => {
        const head = prev[0];
        const newHead = { ...head };
        
        currentDirRef.current = nextDirRef.current;

        switch (currentDirRef.current) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        // Check collision with walls
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          return prev;
        }

        // Check collision with self
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Check food
        if (newHead.x === food.x && newHead.y === food.y) {
          const newScore = score + 10;
          setScore(newScore);
          onScoreChange(newScore);
          setFood({
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
          });
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, 100);
    return () => clearInterval(intervalId);
  }, [food, gameOver, isPaused, score, onScoreChange]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Draw Grid
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= BOARD_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, BOARD_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(BOARD_SIZE, i);
      ctx.stroke();
    }

    // Draw Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(food.x * CELL_SIZE + 2, food.y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);

    // Draw Snake
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#39ff14';
    snake.forEach((segment, index) => {
      if (index === 0) {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = '#39ff14';
      }
      ctx.fillRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    });

    ctx.shadowBlur = 0;

    if (gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      ctx.fillStyle = '#ff00ff';
      ctx.font = '30px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff00ff';
      ctx.fillText('GAME OVER', BOARD_SIZE / 2, BOARD_SIZE / 2 - 20);
      
      ctx.fillStyle = '#00ffff';
      ctx.font = '16px "JetBrains Mono", monospace';
      ctx.shadowColor = '#00ffff';
      ctx.fillText('Press SPACE to Restart', BOARD_SIZE / 2, BOARD_SIZE / 2 + 20);
    } else if (isPaused) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      ctx.fillStyle = '#00ffff';
      ctx.font = '30px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ffff';
      ctx.fillText('PAUSED', BOARD_SIZE / 2, BOARD_SIZE / 2);
    }

  }, [snake, food, gameOver, isPaused]);

  return (
    <div className="relative p-2 rounded-xl border border-cyan-500/30 shadow-[0_0_30px_rgba(0,255,255,0.15)] bg-black/50 backdrop-blur-sm">
      <canvas
        ref={canvasRef}
        width={BOARD_SIZE}
        height={BOARD_SIZE}
        className="rounded-lg bg-[#050505]"
      />
    </div>
  );
};

// --- Music Player Component ---
const MusicPlayer = () => {
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const track = TRACKS[currentTrackIdx];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.log("Audio play failed:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIdx]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md p-6 rounded-2xl border border-fuchsia-500/30 bg-black/60 backdrop-blur-md shadow-[0_0_40px_rgba(255,0,255,0.1)]">
      <audio 
        ref={audioRef} 
        src={track.url} 
        onEnded={nextTrack}
        loop={false}
      />
      
      <div className="text-center mb-6 w-full">
        <h3 className="text-fuchsia-400 font-mono text-xs uppercase tracking-[0.2em] mb-2 opacity-80">Now Playing</h3>
        <div className="relative overflow-hidden h-8 w-full">
          <div className={`whitespace-nowrap font-mono text-cyan-300 text-lg ${isPlaying ? 'animate-marquee' : ''}`}>
            {track.title}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 mb-6">
        <button onClick={prevTrack} className="text-cyan-500 hover:text-cyan-300 transition-colors drop-shadow-[0_0_8px_rgba(0,255,255,0.5)]">
          <SkipBack size={24} />
        </button>
        <button 
          onClick={togglePlay} 
          className="w-14 h-14 flex items-center justify-center rounded-full bg-fuchsia-600 text-white hover:bg-fuchsia-500 transition-all shadow-[0_0_20px_rgba(255,0,255,0.4)] hover:shadow-[0_0_30px_rgba(255,0,255,0.6)]"
        >
          {isPlaying ? <Pause size={28} className="fill-current" /> : <Play size={28} className="fill-current ml-1" />}
        </button>
        <button onClick={nextTrack} className="text-cyan-500 hover:text-cyan-300 transition-colors drop-shadow-[0_0_8px_rgba(0,255,255,0.5)]">
          <SkipForward size={24} />
        </button>
      </div>

      <div className="flex items-center w-full gap-3 text-cyan-600">
        <VolumeX size={16} />
        <input 
          type="range" 
          min="0" 
          max="1" 
          step="0.01" 
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
        />
        <Volume2 size={16} />
      </div>
    </div>
  );
};

// --- Main App ---
export default function App() {
  const [score, setScore] = useState(0);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-fuchsia-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-600/10 blur-[120px] pointer-events-none" />
      
      <header className="mb-8 text-center z-10">
        <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 drop-shadow-[0_0_15px_rgba(255,0,255,0.3)]">
          Neon Snake
        </h1>
        <p className="font-mono text-cyan-400/70 text-sm mt-2 tracking-widest uppercase">Synthwave Edition</p>
      </header>

      <div className="flex flex-col lg:flex-row items-center justify-center gap-12 z-10 w-full max-w-6xl">
        
        {/* Left Side: Score & Stats */}
        <div className="flex flex-col items-center lg:items-end gap-4 w-full lg:w-1/4">
          <div className="bg-black/40 border border-cyan-500/20 rounded-xl p-6 backdrop-blur-md w-full max-w-xs shadow-[0_0_20px_rgba(0,255,255,0.05)]">
            <h2 className="font-mono text-cyan-500/60 text-xs uppercase tracking-[0.2em] mb-1">Score</h2>
            <div className="font-mono text-5xl text-fuchsia-400 drop-shadow-[0_0_10px_rgba(255,0,255,0.5)] text-center lg:text-right">
              {score.toString().padStart(4, '0')}
            </div>
          </div>
          
          <div className="bg-black/40 border border-cyan-500/20 rounded-xl p-6 backdrop-blur-md w-full max-w-xs hidden lg:block">
            <h2 className="font-mono text-cyan-500/60 text-xs uppercase tracking-[0.2em] mb-4">Controls</h2>
            <ul className="font-mono text-sm text-gray-400 space-y-3">
              <li className="flex justify-between"><span>Move:</span> <span className="text-cyan-400">WASD / Arrows</span></li>
              <li className="flex justify-between"><span>Pause:</span> <span className="text-cyan-400">Spacebar</span></li>
            </ul>
          </div>
        </div>

        {/* Center: Game */}
        <div className="flex-shrink-0 relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
          <SnakeGame onScoreChange={setScore} />
        </div>

        {/* Right Side: Music Player */}
        <div className="w-full lg:w-1/4 flex justify-center lg:justify-start">
          <MusicPlayer />
        </div>

      </div>
    </div>
  );
}
