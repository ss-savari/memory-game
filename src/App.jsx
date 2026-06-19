import { useState, useEffect, useRef, useCallback } from "react";

/* ── Design Tokens (from provided palette) ─────────────────────────
   Cream    #F0F5DC  → background / lightest surface
   Sage     #A8D5B5  → success / matched state / positive feedback
   Teal     #5FA8A8  → primary actions / interactive elements
   Slate    #5A7080  → secondary text / card backs / borders
   Charcoal #5C4F52  → high-contrast text / dark accents
   
   Design Theory Applied:
   - Visual Hierarchy: Teal for primary CTA, Charcoal for headings,
     Slate for supporting info, Sage for success/completion
   - Gestalt Similarity: all card backs identical (Slate)
   - Gestalt Figure/Ground: Cream bg makes Teal/Charcoal elements pop
   - Gestalt Proximity: tight grid groups cards as one perceptual unit
   - Gestalt Closure: Sage glow "completes" a found pair visually
   - Gestalt Continuity: progress bar reads left→right linearly
   - Contrast: Charcoal on Cream = high readability ratio
   - Typography: "DM Serif Display" (display) + "DM Sans" (body)
     pairing — warm, humanist, non-generic for a cognition game
─────────────────────────────────────────────────────────────────── */

const T = {
  cream:    "#F0F5DC",
  sage:     "#A8D5B5",
  teal:     "#5FA8A8",
  slate:    "#5A7080",
  charcoal: "#5C4F52",
  // Derived tints/shades
  creamDark:"#E2EAC4",
  sageDark: "#7BBFA0",
  tealDark: "#4A8E8E",
  tealLight:"#8ECECE",
  slateLight:"#8AA4B4",
  slateDark:"#3D5060",
  white:    "#FAFFF0",
};

/* ── Emoji banks ────────────────────────────────────────────────── */
const THEMES = {
  animals: ["🐶","🐱","🦊","🐻","🐨","🐯","🐸","🐵","🦄","🐙","🦋","🐳","🦅","🐘","🐬","🦁","🐺","🦒"],
  space:   ["🚀","🌕","⭐","🪐","🌌","🛸","☄️","🌟","🔭","🛰️","👽","🌍","🌠","💫","🌑","🌞","🌊","🪨"],
  food:    ["🍕","🍔","🌮","🍣","🍩","🍦","🎂","🍇","🍓","🥑","🍋","🌽","🍒","🥐","🍿","🧁","🥥","🫐"],
};

const LEVELS = {
  easy:   { label:"Easy",   pairs:8,  cols:4, desc:"8 pairs · 4×4" },
  medium: { label:"Medium", pairs:12, cols:4, desc:"12 pairs · 4×6" },
  hard:   { label:"Hard",   pairs:18, cols:6, desc:"18 pairs · 6×6" },
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fmtTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function calcScore(pairs, moves, seconds) {
  return Math.max(0, Math.round(10000 - moves * 80 - seconds * 15));
}

function calcStars(pairs, moves) {
  const eff = pairs / moves;
  return eff >= 0.8 ? 3 : eff >= 0.55 ? 2 : 1;
}

/* ══════════════════════════════════════════════════════════════════
   COMPONENT: Card
═══════════════════════════════════════════════════════════════════ */
function Card({ emoji, state: cardState, onClick }) {
  // cardState: 'hidden' | 'flipped' | 'matched' | 'wrong'
  const isFlipped  = cardState === "flipped" || cardState === "matched" || cardState === "wrong";
  const isMatched  = cardState === "matched";
  const isWrong    = cardState === "wrong";

  return (
    <div
      onClick={onClick}
      style={{
        width: "100%",
        aspectRatio: "1",
        cursor: cardState === "matched" ? "default" : "pointer",
        position: "relative",
        transformStyle: "preserve-3d",
        transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        transition: "transform 0.42s cubic-bezier(.4,0,.2,1)",
      }}
    >
      {/* Back face */}
      <div
        style={{
          position: "absolute", inset: 0,
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          borderRadius: 12,
          background: T.slate,
          border: `2px solid ${T.slateDark}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "background 0.2s, border-color 0.2s",
        }}
      >
        {/* Subtle diagonal pattern — Gestalt texture cue on the back */}
        <svg width="40%" height="40%" viewBox="0 0 40 40" style={{ opacity: 0.18 }}>
          <pattern id="hatch" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
            <line x1="0" y1="8" x2="8" y2="0" stroke={T.tealLight} strokeWidth="1.5"/>
          </pattern>
          <rect width="40" height="40" fill="url(#hatch)" rx="4"/>
        </svg>
      </div>

      {/* Front face */}
      <div
        style={{
          position: "absolute", inset: 0,
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "rotateY(180deg)",
          borderRadius: 12,
          background: isMatched
            ? `linear-gradient(135deg, ${T.cream}, #E8F5EC)`
            : isWrong
            ? "#FBECEC"
            : T.white,
          border: `2px solid ${isMatched ? T.sage : isWrong ? "#E88080" : T.creamDark}`,
          boxShadow: isMatched
            ? `0 0 0 3px ${T.sage}55, inset 0 0 16px ${T.sage}22`
            : "none",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "clamp(1.4rem, 4vw, 2.2rem)",
          transition: "border-color 0.2s, background 0.2s",
          animation: isMatched ? "matchPop 0.4s ease" : isWrong ? "wrongShake 0.4s ease" : "none",
        }}
      >
        {emoji}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   COMPONENT: StatChip
═══════════════════════════════════════════════════════════════════ */
function StatChip({ label, value, accent }) {
  return (
    <div style={{
      background: T.white,
      border: `1.5px solid ${T.creamDark}`,
      borderRadius: 10,
      padding: "8px 18px",
      textAlign: "center",
      minWidth: 80,
    }}>
      <div style={{
        fontSize: "1.5rem", fontWeight: 900,
        color: accent || T.charcoal,
        letterSpacing: -1, lineHeight: 1.1,
        fontFamily: "'DM Serif Display', serif",
      }}>{value}</div>
      <div style={{
        fontSize: ".65rem", fontWeight: 700,
        letterSpacing: 1.2, textTransform: "uppercase",
        color: T.slate, marginTop: 2,
      }}>{label}</div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   SCREEN: Setup
═══════════════════════════════════════════════════════════════════ */
function SetupScreen({ onStart }) {
  const [level, setLevel]   = useState("easy");
  const [theme, setTheme]   = useState("animals");

  return (
    <div style={{ maxWidth: 580, margin: "0 auto", padding: "0 0 60px" }}>

      {/* Hero — highest visual weight element on the page */}
      <div style={{ textAlign: "center", padding: "48px 0 36px" }}>
        <h1 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: "clamp(2.6rem, 7vw, 4rem)",
          fontWeight: 400,
          color: T.charcoal,
          letterSpacing: -2,
          lineHeight: 1.05,
        }}>
          Train your{" "}
          <span style={{ color: T.teal, fontStyle: "italic" }}>Memory</span>
        </h1>
        <p style={{ color: T.slate, marginTop: 10, fontSize: "1rem", fontWeight: 400 }}>
          Flip cards · Find pairs · Beat your best score
        </p>

        {/* Persona pills — secondary hierarchy, audience signposting */}
        <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap", marginTop:16 }}>
          {[
            { label:"⚡ Competitive Mode", color: T.teal },
            { label:"🌿 Relaxed Mode",    color: T.sageDark },
          ].map(p => (
            <span key={p.label} style={{
              fontSize: ".72rem", fontWeight: 700,
              letterSpacing: .5, textTransform: "uppercase",
              color: p.color,
              background: p.color + "18",
              border: `1px solid ${p.color}44`,
              padding: "4px 14px", borderRadius: 999,
            }}>{p.label}</span>
          ))}
        </div>
      </div>

      {/* Config card */}
      <div style={{
        background: T.white,
        border: `1.5px solid ${T.creamDark}`,
        borderRadius: 20,
        padding: "28px 28px 32px",
        boxShadow: `0 4px 24px ${T.charcoal}12`,
      }}>

        {/* Level selector */}
        <div style={{ marginBottom: 24 }}>
          <div style={sectionLabel}>Difficulty Level</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
            {Object.entries(LEVELS).map(([key, lv]) => (
              <button key={key} onClick={() => setLevel(key)} style={{
                ...levelBtn,
                borderColor: level === key ? T.teal : T.creamDark,
                background:  level === key ? T.teal + "18" : "transparent",
                color:       level === key ? T.teal : T.charcoal,
              }}>
                <div style={{ fontWeight: 800, fontSize: ".95rem" }}>{lv.label}</div>
                <div style={{ fontSize: ".68rem", color: level===key ? T.teal+"BB" : T.slate, marginTop:3 }}>{lv.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Theme selector */}
        <div style={{ marginBottom: 28 }}>
          <div style={sectionLabel}>Card Theme</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
            {[
              { key:"animals", emoji:"🐾", label:"Animals" },
              { key:"space",   emoji:"🚀", label:"Space"   },
              { key:"food",    emoji:"🍕", label:"Food"    },
            ].map(t => (
              <button key={t.key} onClick={() => setTheme(t.key)} style={{
                ...themeBtn,
                borderColor: theme === t.key ? T.sageDark : T.creamDark,
                background:  theme === t.key ? T.sage+"28" : "transparent",
                color:       theme === t.key ? T.sageDark  : T.charcoal,
              }}>
                <span style={{ fontSize:"1.9rem", display:"block", marginBottom:6 }}>{t.emoji}</span>
                <span style={{ fontWeight:700, fontSize:".88rem" }}>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Primary CTA — highest visual weight in this card */}
        <button onClick={() => onStart(level, theme)} style={{
          display:"block", width:"100%",
          padding:"17px",
          background: `linear-gradient(135deg, ${T.teal}, ${T.tealLight})`,
          border:"none", borderRadius:12,
          color: T.white,
          fontFamily:"'DM Sans', sans-serif",
          fontSize:"1.05rem", fontWeight:800, letterSpacing:.5,
          cursor:"pointer",
          boxShadow:`0 6px 24px ${T.teal}44`,
          transition:"opacity .2s, transform .15s",
        }}
          onMouseEnter={e => { e.target.style.opacity=".9"; e.target.style.transform="translateY(-1px)"; }}
          onMouseLeave={e => { e.target.style.opacity="1";  e.target.style.transform="translateY(0)";    }}
        >
          ▶  Start Game
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   SCREEN: Game
═══════════════════════════════════════════════════════════════════ */
function GameScreen({ level, theme, onWin, onMenu }) {
  const { pairs, cols } = LEVELS[level];
  const totalCards = pairs * 2;

  // Build deck
  const [deck]       = useState(() => shuffle([...THEMES[theme].slice(0,pairs), ...THEMES[theme].slice(0,pairs)]));
  const [cardStates, setCardStates] = useState(() => Array(totalCards).fill("hidden"));
  const [flipped,    setFlipped]    = useState([]);   // indices currently face-up
  const [matched,    setMatched]    = useState(0);
  const [moves,      setMoves]      = useState(0);
  const [seconds,    setSeconds]    = useState(0);
  const [locked,     setLocked]     = useState(false);
  const [combo,      setCombo]      = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const handleCard = useCallback((idx) => {
    if (locked) return;
    if (cardStates[idx] !== "hidden") return;

    const newFlipped = [...flipped, idx];
    setCardStates(prev => { const n=[...prev]; n[idx]="flipped"; return n; });

    if (newFlipped.length < 2) { setFlipped(newFlipped); return; }

    // Two cards face-up
    setMoves(m => m + 1);
    setLocked(true);

    const [a, b] = newFlipped;
    if (deck[a] === deck[b]) {
      // Match!
      setTimeout(() => {
        setCardStates(prev => {
          const n=[...prev]; n[a]="matched"; n[b]="matched"; return n;
        });
        const newMatched = matched + 1;
        setMatched(newMatched);
        setFlipped([]);
        setLocked(false);

        const msgs = ["Nice! ✨","Sharp! 🎯","Great find! 🔥","Excellent! ⚡","Brilliant! 💡"];
        setCombo(msgs[Math.floor(Math.random()*msgs.length)]);
        setTimeout(() => setCombo(null), 900);

        if (newMatched === pairs) {
          clearInterval(timerRef.current);
          setTimeout(() => onWin(moves + 1, seconds, pairs), 400);
        }
      }, 350);
    } else {
      // No match
      setCardStates(prev => { const n=[...prev]; n[a]="wrong"; n[b]="wrong"; return n; });
      setTimeout(() => {
        setCardStates(prev => { const n=[...prev]; n[a]="hidden"; n[b]="hidden"; return n; });
        setFlipped([]);
        setLocked(false);
      }, 900);
    }
  }, [locked, cardStates, flipped, deck, matched, moves, seconds, pairs, onWin]);

  const progress = (matched / pairs) * 100;

  // Responsive card size
  const maxW   = Math.min(typeof window!=="undefined" ? window.innerWidth - 40 : 560, 840);
  const gap    = 10;
  const cSize  = Math.floor((maxW - gap * (cols - 1)) / cols);

  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>

      {/* Top bar */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 0 16px", flexWrap:"wrap", gap:10 }}>
        <div style={{ display:"flex", gap:10 }}>
          <StatChip label="Moves"  value={moves}          accent={T.teal}     />
          <StatChip label="Pairs"  value={`${matched}/${pairs}`} accent={T.sageDark} />
          <StatChip label="Time"   value={fmtTime(seconds)} accent={T.slate}   />
        </div>
        <button onClick={onMenu} style={{
          background:"transparent", border:`1.5px solid ${T.creamDark}`,
          borderRadius:10, color:T.slate,
          fontFamily:"'DM Sans',sans-serif", fontWeight:600, fontSize:".85rem",
          padding:"8px 18px", cursor:"pointer",
        }}>← Menu</button>
      </div>

      {/* Progress bar — Gestalt continuity */}
      <div style={{ background:T.creamDark, borderRadius:999, height:5, marginBottom:18, overflow:"hidden" }}>
        <div style={{
          height:"100%", borderRadius:999,
          background:`linear-gradient(90deg, ${T.teal}, ${T.sage})`,
          width:`${progress}%`, transition:"width .5s ease",
        }}/>
      </div>

      {/* Card grid — Gestalt proximity: tight spacing unifies the grid */}
      <div style={{
        display:"grid",
        gridTemplateColumns:`repeat(${cols}, ${cSize}px)`,
        gap:`${gap}px`,
        justifyContent:"center",
        perspective:1200,
      }}>
        {deck.map((emoji, i) => (
          <Card key={i} emoji={emoji} state={cardStates[i]} onClick={() => handleCard(i)} />
        ))}
      </div>

      {/* Combo toast */}
      {combo && (
        <div style={{
          position:"fixed", top:"42%", left:"50%",
          transform:"translate(-50%,-50%)",
          background:`linear-gradient(135deg, ${T.teal}, ${T.sage})`,
          color:T.white,
          fontFamily:"'DM Serif Display',serif",
          fontSize:"1.4rem", fontWeight:400,
          padding:"12px 28px", borderRadius:999,
          pointerEvents:"none", zIndex:9999,
          boxShadow:`0 8px 32px ${T.teal}55`,
          animation:"comboAnim .9s ease forwards",
        }}>{combo}</div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   SCREEN: Win
═══════════════════════════════════════════════════════════════════ */
function WinScreen({ moves, seconds, pairs, level, theme, onReplay, onMenu }) {
  const score  = calcScore(pairs, moves, seconds);
  const stars  = calcStars(pairs, moves);
  const msgs   = [
    "You got there! Keep practising. 💪",
    "Well done! Great memory. 🌿",
    "Incredible! Near-perfect play. 🧠",
  ];

  // Persist best score
  const key   = `mv-best-${level}-${theme}`;
  const prev  = parseInt(typeof localStorage !== "undefined" ? localStorage.getItem(key)||"0" : "0");
  const isNew = score > prev;
  if (isNew && typeof localStorage !== "undefined") localStorage.setItem(key, String(score));
  const best  = Math.max(score, prev);

  return (
    <div style={{ maxWidth:520, margin:"0 auto", textAlign:"center", padding:"56px 20px 80px" }}>
      <span style={{ fontSize:"5rem", display:"block", marginBottom:12, animation:"trophyBounce 1s ease infinite alternate" }}>🏆</span>

      <div style={{ fontSize:"1.8rem", letterSpacing:4, marginBottom:6 }}>
        {"⭐".repeat(stars)}{"☆".repeat(3-stars)}
      </div>

      <h2 style={{
        fontFamily:"'DM Serif Display',serif",
        fontSize:"clamp(2rem,6vw,3rem)",
        fontWeight:400, letterSpacing:-1.5,
        color:T.charcoal, lineHeight:1.1,
      }}>
        You <span style={{ color:T.teal, fontStyle:"italic" }}>crushed</span> it!
      </h2>

      <p style={{ color:T.slate, marginTop:8, fontSize:"1rem" }}>{msgs[stars-1]}</p>
      {isNew && (
        <div style={{
          display:"inline-block", marginTop:10,
          background:T.sage+"33", border:`1px solid ${T.sageDark}55`,
          color:T.sageDark, fontWeight:700, fontSize:".8rem",
          letterSpacing:1, textTransform:"uppercase",
          padding:"4px 14px", borderRadius:999,
        }}>🎉 New Best Score!</div>
      )}

      {/* Stats row */}
      <div style={{ display:"flex", gap:14, justifyContent:"center", flexWrap:"wrap", margin:"32px 0" }}>
        {[
          { label:"Moves",     value:moves,          accent:T.teal     },
          { label:"Time",      value:fmtTime(seconds), accent:T.sageDark },
          { label:"Score",     value:score,           accent:T.charcoal },
          { label:"All-time Best", value:best,        accent:T.slate    },
        ].map(s => (
          <div key={s.label} style={{
            background:T.white,
            border:`1.5px solid ${T.creamDark}`,
            borderRadius:14, padding:"18px 22px", minWidth:110,
          }}>
            <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:1.2, textTransform:"uppercase", color:T.slate, marginBottom:4 }}>{s.label}</div>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:"1.9rem", color:s.accent, letterSpacing:-1 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
        <button onClick={onReplay} style={{
          padding:"14px 32px",
          background:`linear-gradient(135deg, ${T.teal}, ${T.tealLight})`,
          border:"none", borderRadius:12,
          color:T.white, fontFamily:"'DM Sans',sans-serif",
          fontSize:"1rem", fontWeight:800, cursor:"pointer",
          boxShadow:`0 6px 20px ${T.teal}44`,
        }}>🔄 Play Again</button>

        <button onClick={onMenu} style={{
          padding:"14px 32px",
          background:"transparent",
          border:`2px solid ${T.creamDark}`,
          borderRadius:12, color:T.charcoal,
          fontFamily:"'DM Sans',sans-serif",
          fontSize:"1rem", fontWeight:700, cursor:"pointer",
        }}>🏠 Change Settings</button>
      </div>
    </div>
  );
}

/* ── Shared style objects ───────────────────────────────────────── */
const sectionLabel = {
  fontSize:".68rem", fontWeight:700, letterSpacing:1.5,
  textTransform:"uppercase", color:T.slate, marginBottom:10,
};
const levelBtn = {
  border:"2px solid", borderRadius:12, background:"transparent",
  fontFamily:"'DM Sans',sans-serif", cursor:"pointer",
  padding:"14px 8px", textAlign:"center",
  transition:"border-color .2s, background .2s, color .2s",
};
const themeBtn = {
  border:"2px solid", borderRadius:12, background:"transparent",
  fontFamily:"'DM Sans',sans-serif", cursor:"pointer",
  padding:"18px 10px 14px", textAlign:"center",
  transition:"border-color .2s, background .2s, color .2s",
};

/* ══════════════════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════════════════ */
export default function MemoryVault() {
  const [screen,  setScreen]  = useState("setup"); // setup | game | win
  const [config,  setConfig]  = useState({ level:"easy", theme:"animals" });
  const [result,  setResult]  = useState(null);

  function handleStart(level, theme) {
    setConfig({ level, theme });
    setScreen("game");
  }
  function handleWin(moves, seconds, pairs) {
    setResult({ moves, seconds, pairs });
    setScreen("win");
  }
  function handleReplay() {
    setScreen("game");
    setResult(null);
  }
  function handleMenu() {
    setScreen("setup");
    setResult(null);
  }

  return (
    <>
      {/* Global styles injected once */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
        body { background:${T.cream}; }
        @keyframes matchPop {
          0%   { transform:rotateY(180deg) scale(1); }
          50%  { transform:rotateY(180deg) scale(1.08); }
          100% { transform:rotateY(180deg) scale(1); }
        }
        @keyframes wrongShake {
          0%,100% { transform:rotateY(180deg) translateX(0); }
          25%     { transform:rotateY(180deg) translateX(-5px); }
          75%     { transform:rotateY(180deg) translateX(5px); }
        }
        @keyframes trophyBounce {
          from { transform:translateY(0); }
          to   { transform:translateY(-10px); }
        }
        @keyframes comboAnim {
          0%   { transform:translate(-50%,-50%) scale(0); opacity:0; }
          20%  { transform:translate(-50%,-50%) scale(1.08); opacity:1; }
          70%  { transform:translate(-50%,-50%) scale(1); opacity:1; }
          100% { transform:translate(-50%,-60%) scale(.9); opacity:0; }
        }
        @keyframes fadeIn {
          from { opacity:0; transform:translateY(8px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>

      {/* Page shell */}
      <div style={{
        minHeight:"100vh",
        background:T.cream,
        fontFamily:"'DM Sans', sans-serif",
        color:T.charcoal,
      }}>

        {/* Header — consistent navigation landmark */}
        <header style={{
          maxWidth:900, margin:"0 auto",
          padding:"22px 20px 0",
          display:"flex", justifyContent:"space-between", alignItems:"center",
        }}>
          <div style={{
            fontFamily:"'DM Serif Display',serif",
            fontSize:"1.55rem", fontWeight:400,
            letterSpacing:-1, color:T.charcoal,
          }}>
            Memory<span style={{ color:T.teal }}>Vault</span>
          </div>
          <div style={{
            fontSize:".75rem", fontWeight:700,
            letterSpacing:.5, textTransform:"uppercase",
            color:T.teal,
            background:T.teal+"18",
            border:`1px solid ${T.teal}33`,
            padding:"4px 14px", borderRadius:999,
          }} id="best-badge">
            SEG3125 · A3
          </div>
        </header>

        {/* Screen container with fade animation */}
        <div key={screen} style={{ animation:"fadeIn .35s ease" }}>
          {screen === "setup" && (
            <div style={{ padding:"0 20px" }}>
              <SetupScreen onStart={handleStart} />
            </div>
          )}

          {screen === "game" && (
            <div style={{ padding:"0 20px" }}>
              <GameScreen
                key={`${config.level}-${config.theme}`}
                level={config.level}
                theme={config.theme}
                onWin={handleWin}
                onMenu={handleMenu}
              />
            </div>
          )}

          {screen === "win" && result && (
            <WinScreen
              moves={result.moves}
              seconds={result.seconds}
              pairs={result.pairs}
              level={config.level}
              theme={config.theme}
              onReplay={handleReplay}
              onMenu={handleMenu}
            />
          )}
        </div>
      </div>
    </>
  );
}