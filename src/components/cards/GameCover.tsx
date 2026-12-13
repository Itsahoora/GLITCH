import { useId } from "react";
import type { GameId } from "@/types/game";

interface GameCoverProps {
  gameId: GameId;
  className?: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ------------------------------------------------------------------ SHIFT */

function ShiftArt({ uid }: { uid: string }) {
  const floorDepthLines = Array.from({ length: 9 }, (_, index) => {
    const t = index / 8;
    return {
      x1: lerp(300, 560, t),
      y1: 330,
      x2: lerp(120, 720, t),
      y2: 460,
    };
  });

  const floorCrossLines = Array.from({ length: 5 }, (_, index) => {
    const u = (index + 1) / 6;
    return {
      x1: lerp(300, 120, u),
      y1: lerp(330, 460, u),
      x2: lerp(560, 720, u),
      y2: lerp(330, 460, u),
    };
  });

  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="presentation" focusable="false">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#1a1030" />
          <stop offset="0.5" stopColor="#0c0a16" />
          <stop offset="1" stopColor="#07080c" />
        </linearGradient>
        <radialGradient id={`${uid}-portal`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4f2fa" stopOpacity="0.95" />
          <stop offset="0.18" stopColor="#d9b7ff" stopOpacity="0.9" />
          <stop offset="0.46" stopColor="#a855f7" stopOpacity="0.55" />
          <stop offset="0.78" stopColor="#5b21b6" stopOpacity="0.18" />
          <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#a855f7" stopOpacity="0.42" />
          <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-cyan`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#38d9ff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#38d9ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141021" />
          <stop offset="1" stopColor="#090a10" />
        </linearGradient>
        <linearGradient id={`${uid}-wallL`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0b0a12" />
          <stop offset="1" stopColor="#181126" />
        </linearGradient>
        <linearGradient id={`${uid}-wallR`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#090a10" />
          <stop offset="1" stopColor="#141022" />
        </linearGradient>
        <pattern id={`${uid}-scan`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#000" opacity="0.22" />
        </pattern>
        <radialGradient id={`${uid}-vignette`} cx="0.55" cy="0.45" r="0.72">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </radialGradient>
      </defs>

      <rect width="800" height="500" fill={`url(#${uid}-bg)`} />
      <ellipse cx="640" cy="130" rx="260" ry="190" fill={`url(#${uid}-glow)`} />
      <ellipse cx="140" cy="430" rx="220" ry="160" fill={`url(#${uid}-cyan)`} opacity="0.5" />

      {/* chamber shell */}
      <polygon points="120,30 300,150 560,150 720,30" fill="#0c0a14" stroke="#2b1f42" strokeWidth="1" />
      <polygon points="120,30 300,150 300,330 120,460" fill={`url(#${uid}-wallL)`} stroke="#251a3a" strokeWidth="1" />
      <polygon points="720,30 560,150 560,330 720,460" fill={`url(#${uid}-wallR)`} stroke="#251a3a" strokeWidth="1" />
      <rect x="300" y="150" width="260" height="180" fill="#0d0b17" stroke="#33224f" strokeWidth="1" />
      <polygon points="120,460 300,330 560,330 720,460" fill={`url(#${uid}-floor)`} stroke="#2d2046" strokeWidth="1" />

      {/* floor grid */}
      <g stroke="#38d9ff" strokeWidth="0.7" opacity="0.22">
        {floorDepthLines.map((line, index) => (
          <line key={`d-${index}`} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
        ))}
        {floorCrossLines.map((line, index) => (
          <line key={`c-${index}`} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
        ))}
      </g>

      {/* back wall detail */}
      <g opacity="0.6" stroke="#a855f7" strokeWidth="0.7">
        <line x1="300" y1="240" x2="560" y2="240" opacity="0.25" />
        <line x1="300" y1="300" x2="560" y2="300" opacity="0.18" />
        <line x1="430" y1="150" x2="430" y2="330" opacity="0.15" />
      </g>

      {/* exit portal */}
      <g transform="translate(430 241)">
        <ellipse rx="150" ry="150" fill={`url(#${uid}-portal)`} opacity="0.55" />
        <ellipse rx="62" ry="74" fill="#0a0613" stroke="#a855f7" strokeWidth="3.5" />
        <ellipse rx="62" ry="74" fill="none" stroke="#d9b7ff" strokeWidth="1" opacity="0.9" />
        <ellipse rx="49" ry="60" fill="none" stroke="#38d9ff" strokeWidth="1.2" opacity="0.7" strokeDasharray="6 5" />
        <ellipse rx="75" ry="88" fill="none" stroke="#a855f7" strokeWidth="0.8" opacity="0.3" />
        <circle cx="-24" cy="-30" r="3" fill="#f4f2fa" opacity="0.8" />
        <circle cx="18" cy="20" r="2" fill="#38d9ff" opacity="0.7" />
        <circle cx="10" cy="-42" r="1.5" fill="#c7ff4a" opacity="0.7" />
      </g>

      {/* floating crates */}
      <g>
        <polygon points="330,398 384,378 438,398 384,420" fill="#1b1529" stroke="#3b2a5c" strokeWidth="1" />
        <polygon points="330,398 330,358 384,338 384,378" fill="#120e1e" stroke="#35254f" strokeWidth="1" />
        <polygon points="384,378 438,398 438,358 384,338" fill="#0e0b17" stroke="#35254f" strokeWidth="1" />
        <polyline points="334,394 384,376 434,394" fill="none" stroke="#c7ff4a" strokeWidth="1.4" opacity="0.7" />
      </g>

      <g opacity="0.85">
        <polygon points="612,416 646,404 680,416 646,429" fill="#1b1529" stroke="#3b2a5c" strokeWidth="1" />
        <polygon points="612,416 612,392 646,380 646,404" fill="#120e1e" stroke="#35254f" strokeWidth="1" />
        <polygon points="646,404 680,416 680,392 646,380" fill="#0e0b17" stroke="#35254f" strokeWidth="1" />
      </g>

      {/* player signal */}
      <g transform="translate(402 378)">
        <ellipse cx="0" cy="38" rx="24" ry="6" fill="#c7ff4a" opacity="0.22" />
        <ellipse cx="0" cy="23" rx="14" ry="3.1" fill="none" stroke="#c7ff4a" strokeWidth="1.4" opacity="0.9" />
        <path d="M-9 22 L-7 -8 L7 -8 L9 22 Z" fill="#0d0a15" stroke="#38d9ff" strokeWidth="1.4" />
        <rect x="-6" y="-3" width="12" height="5" rx="1" fill="#38d9ff" opacity="0.85" />
        <path d="M0 -9 L0 -16" stroke="#c7ff4a" strokeWidth="1.4" />
        <circle cx="0" cy="-18" r="2" fill="#c7ff4a" />
      </g>

      {/* gravity glyphs */}
      <g transform="translate(172 200)" fill="none" strokeLinecap="square">
        <g stroke="#38d9ff" strokeWidth="1.6" opacity="0.75">
          <path d="M0 0 L0 -34 M0 -34 L-8 -25 M0 -34 L8 -25" />
          <path d="M0 22 L0 -12 M0 -12 L-8 -3 M0 -12 L8 -3" opacity="0.5" />
        </g>
        <g stroke="#a855f7" strokeWidth="1.1" opacity="0.45">
          <path d="M22 0 L22 34 M22 34 L14 25 M22 34 L30 25" />
        </g>
      </g>

      {/* data fragments */}
      <g fill="#c7ff4a">
        <polygon points="250,160 256,172 250,184 244,172" opacity="0.9" />
        <polygon points="590,300 595,310 590,320 585,310" opacity="0.55" />
        <polygon points="680,220 684,228 680,236 676,228" opacity="0.4" />
      </g>

      {/* UI annotations */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="9" letterSpacing="2.4" fill="#9295a5">
        <text x="62" y="62" opacity="0.85">TEST CHAMBER 01</text>
        <text x="62" y="78" opacity="0.45" fontSize="7.5">GRAVITY VECTOR // UNSTABLE</text>
        <text x="650" y="448" opacity="0.55" fontSize="7.5">EXIT PORTAL</text>
      </g>
      <g stroke="#c7ff4a" strokeWidth="1.4" opacity="0.85">
        <path d="M62 88 L62 104 M62 88 L78 88" />
        <path d="M738 448 L722 448 M738 448 L738 432" />
      </g>

      {/* glitch slices */}
      <g opacity="0.5">
        <rect x="548" y="66" width="88" height="3" fill="#38d9ff" opacity="0.5" />
        <rect x="562" y="72" width="46" height="2" fill="#ff526b" opacity="0.45" />
        <rect x="96" y="402" width="62" height="2" fill="#a855f7" opacity="0.5" />
        <rect x="330" y="146" width="26" height="4" fill="#c7ff4a" opacity="0.35" />
      </g>

      <rect width="800" height="500" fill={`url(#${uid}-scan)`} opacity="0.6" />
      <rect width="800" height="500" fill={`url(#${uid}-vignette)`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ REWIND */

function RewindArt({ uid }: { uid: string }) {
  const ticks = Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    const inner = index % 4 === 0 ? 128 : 138;
    const outer = 148;
    return {
      x1: 530 + Math.cos(angle) * inner,
      y1: 250 + Math.sin(angle) * inner,
      x2: 530 + Math.cos(angle) * outer,
      y2: 250 + Math.sin(angle) * outer,
      strong: index % 4 === 0,
    };
  });

  const trail = [
    { x: 120, y: 330 },
    { x: 185, y: 300 },
    { x: 250, y: 318 },
    { x: 315, y: 268 },
    { x: 380, y: 286 },
  ];

  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="presentation" focusable="false">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#061119" />
          <stop offset="0.55" stopColor="#080a11" />
          <stop offset="1" stopColor="#0e0819" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4f2fa" stopOpacity="0.9" />
          <stop offset="0.2" stopColor="#38d9ff" stopOpacity="0.65" />
          <stop offset="0.6" stopColor="#38d9ff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#38d9ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#a855f7" stopOpacity="0.3" />
          <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-trail`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c7ff4a" stopOpacity="0" />
          <stop offset="0.5" stopColor="#c7ff4a" stopOpacity="0.7" />
          <stop offset="1" stopColor="#38d9ff" stopOpacity="0.9" />
        </linearGradient>
        <pattern id={`${uid}-scan`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#000" opacity="0.25" />
        </pattern>
        <pattern id={`${uid}-grid`} width="46" height="46" patternUnits="userSpaceOnUse">
          <path d="M46 0 L0 0 0 46" fill="none" stroke="#38d9ff" strokeWidth="0.6" opacity="0.12" />
        </pattern>
        <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.7" />
        </radialGradient>
      </defs>

      <rect width="800" height="500" fill={`url(#${uid}-bg)`} />
      <rect width="800" height="500" fill={`url(#${uid}-grid)`} />
      <ellipse cx="530" cy="250" rx="330" ry="260" fill={`url(#${uid}-halo)`} />
      <ellipse cx="530" cy="250" rx="220" ry="220" fill={`url(#${uid}-core)`} opacity="0.55" />

      {/* timeline mechanism */}
      <g>
        <circle cx="530" cy="250" r="178" fill="none" stroke="#1b3a49" strokeWidth="1" />
        <circle cx="530" cy="250" r="148" fill="none" stroke="#25576b" strokeWidth="1.2" />
        <circle cx="530" cy="250" r="108" fill="none" stroke="#2f6f86" strokeWidth="1" opacity="0.7" />
        {ticks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.strong ? "#38d9ff" : "#245267"}
            strokeWidth={tick.strong ? 1.4 : 0.8}
            opacity={tick.strong ? 0.85 : 0.5}
          />
        ))}
        <circle cx="530" cy="250" r="148" fill="none" stroke="#38d9ff" strokeWidth="2.4" strokeDasharray="160 780" strokeLinecap="round" opacity="0.85" transform="rotate(-58 530 250)" />
        <circle cx="530" cy="250" r="178" fill="none" stroke="#c7ff4a" strokeWidth="1.2" strokeDasharray="44 900" opacity="0.8" transform="rotate(116 530 250)" />
        <circle cx="530" cy="250" r="76" fill="#061016" stroke="#38d9ff" strokeWidth="1.4" />
        <path d="M518 228 L552 250 L518 272 Z" fill="none" stroke="#38d9ff" strokeWidth="2" />
        <path d="M542 228 L508 250 L542 272 Z" fill="none" stroke="#c7ff4a" strokeWidth="1.2" opacity="0.7" />
        <circle cx="530" cy="250" r="6" fill="#f4f2fa" opacity="0.9" />
      </g>

      {/* rewinding trail */}
      <g>
        <path
          d="M120 330 L185 300 L250 318 L315 268 L380 286"
          fill="none"
          stroke={`url(#${uid}-trail)`}
          strokeWidth="2"
          strokeDasharray="5 6"
        />
        {trail.map((point, index) => (
          <g key={index} opacity={0.28 + index * 0.14}>
            <circle cx={point.x} cy={point.y} r={index === trail.length - 1 ? 7 : 4} fill={index === trail.length - 1 ? "#c7ff4a" : "#38d9ff"} />
            <rect x={point.x - 9} y={point.y + 14} width="18" height="2" fill="#38d9ff" opacity="0.35" />
          </g>
        ))}
        <g transform="translate(120 330)">
          <circle r="26" fill="none" stroke="#c7ff4a" strokeWidth="1" opacity="0.4" strokeDasharray="3 4" />
          <path d="M0 -12 L0 12 M-12 0 L12 0" stroke="#c7ff4a" strokeWidth="1" opacity="0.6" />
        </g>
      </g>

      {/* floating geometry echoes */}
      <g fill="none" stroke="#38d9ff" opacity="0.35">
        <rect x="646" y="364" width="44" height="44" strokeWidth="1" transform="rotate(12 668 386)" />
        <rect x="682" y="336" width="26" height="26" strokeWidth="0.8" transform="rotate(-8 695 349)" />
        <rect x="614" y="406" width="16" height="16" strokeWidth="0.8" transform="rotate(22 622 414)" />
      </g>

      {/* glitch marks */}
      <g>
        <rect x="92" y="92" width="96" height="3" fill="#38d9ff" opacity="0.55" />
        <rect x="108" y="99" width="40" height="2" fill="#ff526b" opacity="0.6" />
        <rect x="600" y="78" width="76" height="2" fill="#a855f7" opacity="0.5" />
        <rect x="618" y="84" width="32" height="4" fill="#c7ff4a" opacity="0.3" />
        <rect x="300" y="444" width="120" height="2" fill="#38d9ff" opacity="0.35" />
      </g>

      <g fontFamily="JetBrains Mono, monospace" fontSize="9" letterSpacing="2.4" fill="#9295a5">
        <text x="62" y="62" opacity="0.85">CAUSALITY BUFFER</text>
        <text x="62" y="78" opacity="0.45" fontSize="7.5">STATE HISTORY // 6.0S WINDOW</text>
        <text x="656" y="448" opacity="0.55" fontSize="7.5">REWIND ARMED</text>
      </g>
      <g stroke="#c7ff4a" strokeWidth="1.4" opacity="0.85">
        <path d="M62 88 L62 104 M62 88 L78 88" />
        <path d="M738 448 L722 448 M738 448 L738 432" />
      </g>

      <rect width="800" height="500" fill={`url(#${uid}-scan)`} opacity="0.5" />
      <rect width="800" height="500" fill={`url(#${uid}-vignette)`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ GLITCH RUN */

function GlitchRunArt({ uid }: { uid: string }) {
  const lanePairs = [
    [96, 368],
    [234, 466],
    [362, 514],
    [438, 486],
    [566, 438],
    [704, 332],
  ];

  const horizonCrossings = Array.from({ length: 7 }, (_, index) => {
    const t = Math.pow((index + 1) / 8, 1.8);
    return { y: lerp(286, 470, t), opacity: 0.1 + t * 0.45 };
  });

  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="presentation" focusable="false">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120a20" />
          <stop offset="0.55" stopColor="#0a0a12" />
          <stop offset="1" stopColor="#06070b" />
        </linearGradient>
        <linearGradient id={`${uid}-sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c7ff4a" />
          <stop offset="0.45" stopColor="#38d9ff" />
          <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#a855f7" stopOpacity="0.5" />
          <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-lime`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c7ff4a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#c7ff4a" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${uid}-scan`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#000" opacity="0.24" />
        </pattern>
        <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.72" />
        </radialGradient>
      </defs>

      <rect width="800" height="500" fill={`url(#${uid}-bg)`} />
      <ellipse cx="400" cy="250" rx="330" ry="220" fill={`url(#${uid}-halo)`} />

      {/* distant grid sun */}
      <g>
        <circle cx="400" cy="258" r="92" fill="#0a0a12" stroke="#38d9ff" strokeWidth="1.2" opacity="0.85" />
        <circle cx="400" cy="258" r="72" fill={`url(#${uid}-sun)`} opacity="0.2" />
        <path d="M344 258 A56 56 0 0 1 456 258" fill="none" stroke="#c7ff4a" strokeWidth="2" opacity="0.8" />
        <path d="M358 258 A42 42 0 0 1 442 258" fill="none" stroke="#38d9ff" strokeWidth="1" opacity="0.5" />
        <g stroke="#0a0a12" strokeWidth="3">
          <line x1="400" y1="186" x2="400" y2="330" opacity="0.6" />
          <line x1="330" y1="258" x2="470" y2="258" opacity="0.4" />
        </g>
      </g>

      {/* track */}
      <rect x="56" y="258" width="688" height="220" fill="#07080d" opacity="0.72" />
      {lanePairs.map(([x1], index) => (
        <line
          key={index}
          x1={x1}
          y1={500}
          x2={400}
          y2={258}
          stroke={index % 2 === 0 ? "#38d9ff" : "#c7ff4a"}
          strokeWidth={index === 0 || index === lanePairs.length - 1 ? 1.4 : 2}
          opacity={index === 0 || index === lanePairs.length - 1 ? 0.35 : 0.7}
          strokeDasharray={index === 0 || index === lanePairs.length - 1 ? "0" : "14 18"}
        />
      ))}
      {horizonCrossings.map((line, index) => (
        <line
          key={`h-${index}`}
          x1={lerp(400, 56, (line.y - 258) / 242)}
          y1={line.y}
          x2={lerp(400, 744, (line.y - 258) / 242)}
          y2={line.y}
          stroke="#38d9ff"
          strokeWidth="0.9"
          opacity={line.opacity * 0.55}
        />
      ))}

      {/* horizon haze */}
      <rect x="56" y="252" width="688" height="14" fill={`url(#${uid}-lime)`} opacity="0.12" />

      {/* obstacles */}
      <g transform="translate(252 338)">
        <polygon points="0,42 50,28 100,42 100,0 50,-14 0,0" fill="#140d20" stroke="#ff526b" strokeWidth="1.4" />
        <polygon points="0,42 50,56 100,42 50,28" fill="#2a0d16" stroke="#ff526b" strokeWidth="1" opacity="0.9" />
        <line x1="50" y1="56" x2="50" y2="72" stroke="#ff526b" strokeWidth="0.8" opacity="0.4" />
      </g>
      <g transform="translate(514 348)" opacity="0.92">
        <polygon points="0,30 36,20 72,30 72,0 36,-10 0,0" fill="#140d20" stroke="#ff526b" strokeWidth="1.2" />
        <polygon points="0,30 36,40 72,30 36,20" fill="#2a0d16" stroke="#ff526b" strokeWidth="1" opacity="0.9" />
      </g>
      <g transform="translate(586 398)">
        <polygon points="0,64 44,46 88,64 88,8 44,-10 0,8" fill="#120d1c" stroke="#a855f7" strokeWidth="1.4" opacity="0.85" />
        <polygon points="0,64 44,82 88,64 44,46" fill="#1e1030" stroke="#a855f7" strokeWidth="1" opacity="0.7" />
      </g>

      {/* runner */}
      <g transform="translate(398 372)">
        <ellipse cx="0" cy="52" rx="30" ry="9" fill="#c7ff4a" opacity="0.18" />
        <path d="M-8 46 L-4 6 L8 6 L12 46 Z" fill="#0d0a15" stroke="#38d9ff" strokeWidth="1.5" />
        <rect x="-6" y="12" width="14" height="5" rx="1" fill="#c7ff4a" opacity="0.9" />
        <path d="M-4 46 L-16 60 M8 46 L20 60" stroke="#38d9ff" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-3 6 L-3 -4" stroke="#c7ff4a" strokeWidth="1.4" />
        <circle cx="-3" cy="-7" r="2.4" fill="#c7ff4a" />
      </g>

      {/* fragments */}
      <g fill="#c7ff4a">
        <polygon points="330,276 338,290 330,304 322,290" opacity="0.95" />
        <polygon points="470,282 477,294 470,306 463,294" opacity="0.8" />
        <polygon points="286,222 292,232 286,242 280,232" opacity="0.55" />
        <polygon points="536,236 542,246 536,256 530,246" opacity="0.4" />
      </g>

      {/* speed streaks */}
      <g stroke="#f4f2fa" opacity="0.25">
        <line x1="120" y1="210" x2="190" y2="210" strokeWidth="1" />
        <line x1="620" y1="190" x2="700" y2="190" strokeWidth="1.2" />
        <line x1="660" y1="300" x2="720" y2="300" strokeWidth="0.8" />
        <line x1="86" y1="330" x2="120" y2="330" strokeWidth="0.8" />
      </g>

      {/* glitch bands */}
      <g>
        <rect x="88" y="120" width="128" height="4" fill="#38d9ff" opacity="0.6" />
        <rect x="98" y="128" width="52" height="2" fill="#ff526b" opacity="0.55" />
        <rect x="566" y="128" width="150" height="3" fill="#a855f7" opacity="0.5" />
        <rect x="642" y="136" width="54" height="5" fill="#c7ff4a" opacity="0.3" />
        <rect x="250" y="456" width="92" height="3" fill="#38d9ff" opacity="0.3" />
        <rect x="452" y="446" width="44" height="2" fill="#ff526b" opacity="0.35" />
      </g>

      <g fontFamily="JetBrains Mono, monospace" fontSize="9" letterSpacing="2.4" fill="#9295a5">
        <text x="62" y="62" opacity="0.85">LANE INTEGRITY</text>
        <text x="62" y="78" opacity="0.45" fontSize="7.5">CORRUPTION // ESCALATING</text>
        <text x="644" y="448" opacity="0.55" fontSize="7.5">RUN 0005</text>
      </g>
      <g stroke="#c7ff4a" strokeWidth="1.4" opacity="0.85">
        <path d="M62 88 L62 104 M62 88 L78 88" />
        <path d="M738 448 L722 448 M738 448 L738 432" />
      </g>

      <rect width="800" height="500" fill={`url(#${uid}-scan)`} opacity="0.5" />
      <rect width="800" height="500" fill={`url(#${uid}-vignette)`} />
    </svg>
  );
}

export function GameCover({ gameId, className }: GameCoverProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <div className={`game-cover ${className ?? ""}`} aria-hidden="true">
      {gameId === "shift" ? <ShiftArt uid={uid} /> : null}
      {gameId === "rewind" ? <RewindArt uid={uid} /> : null}
      {gameId === "glitch-run" ? <GlitchRunArt uid={uid} /> : null}
    </div>
  );
}
