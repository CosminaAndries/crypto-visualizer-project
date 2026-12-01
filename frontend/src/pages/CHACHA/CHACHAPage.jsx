import { useEffect, useMemo, useState } from "react";
import "./CHACHA.css";

const API_URL = "http://localhost:8080/api/chacha20/steps";

function MatrixGrid({ matrix, changed = [], stepKey = 0, selectedCell, onSelectCell }) {
  const changedSet = useMemo(
    () => new Set(changed.map(([r, c]) => `${r},${c}`)),
    [changed]
  );

  return (
    <div className="matrix">
      {matrix.map((row, r) =>
        row.map((val, c) => {
          const isChanged = changedSet.has(`${r},${c}`);
          const isSelected = selectedCell && selectedCell[0] === r && selectedCell[1] === c;

          return (
            <button
              type="button"
              key={`${stepKey}-${r}-${c}-${val}`}
              onClick={() => onSelectCell && onSelectCell([r, c])}
              className={`cell ${isChanged ? "changed" : ""} ${isSelected ? "selected" : ""}`}
              title={`Word [${r}, ${c}]: 0x${val}`}
            >
              {val}
            </button>
          );
        })
      )}
    </div>
  );
}

export default function App() {
  const [plaintext, setPlaintext] = useState("Ladies and Gentlemen of the class of '99:");
  const [secretKey, setSecretKey] = useState("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f");
  const [nonce, setNonce] = useState("000000000000004a");
  const [counter, setCounter] = useState(1);

  const [responseMeta, setResponseMeta] = useState(null);
  const [steps, setSteps] = useState([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(700);
  const [selectedCell, setSelectedCell] = useState([0, 0]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchSteps(e) {
    if (e) e.preventDefault();
    setPlaying(false);
    setError("");
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plaintext,
          key: secretKey,
          nonce,
          counter: Number(counter) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.detail || "Eroare la calcularea pașilor ChaCha20.");
      }
      setResponseMeta({
        keystreamHex: data.keystreamHex,
        ciphertextHex: data.ciphertextHex,
      });
      setSteps(data.steps || []);
      setIndex(0);
    } catch (err) {
      setError(err.message || "Nu m-am putut conecta la backend (verifică portul 8080).");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSteps();
  }, []);

  useEffect(() => {
    if (!playing || steps.length === 0) return;
    const id = setInterval(() => {
      setIndex((prev) => {
        if (prev < steps.length - 1) return prev + 1;
        setPlaying(false);
        return prev;
      });
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, steps.length, speedMs]);

  const current = steps[index];
  const [selR, selC] = selectedCell;
  const activeFormula =
    current && current.formulas && current.formulas[selR]
      ? current.formulas[selR][selC]
      : null;

  return (
    <div className="page">
      <div className="container">
        <div className="eyebrow">CRYPTOGRAPHY, ONE STEP AT A TIME</div>
        <h1>ChaCha20 Stream Cipher</h1>
        <p className="subtitle">
          20 ARX rounds (column and diagonal quarter-rounds) plus feed-forward addition computed on the backend.
        </p>

        <form className="controls-bar" onSubmit={fetchSteps}>
          <label>
            Plaintext (≤ 64 bytes)
            <input
              value={plaintext}
              onChange={(e) => setPlaintext(e.target.value)}
            />
          </label>
          <label>
            Key (32B text or 64 hex)
            <input
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
            />
          </label>
          <label>
            Nonce (12B text or 24 hex)
            <input
              value={nonce}
              onChange={(e) => setNonce(e.target.value)}
            />
          </label>
          <label>
            Counter
            <input
              type="number"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Computing..." : "Compute steps"}
          </button>
        </form>

        {responseMeta && (
          <div className="summary-strip">
            <div>
              <span>Keystream (first 16B):</span>{" "}
              <code>{responseMeta.keystreamHex?.slice(0, 32)}…</code>
            </div>
            <div>
              <span>Ciphertext (hex):</span> <code>{responseMeta.ciphertextHex}</code>
            </div>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        {current && (
          <div className="grid-layout">
            <div key={index} className="panel panel-animate">
              <div className="step-meta">
                Step {current.step} of {steps.length} · Round {current.round} · {current.operation}
              </div>
              <h2 className="step-title">{current.title}</h2>
              <p className="step-note">{current.note}</p>

              <div className="eyebrow">4×4 State Matrix (32-bit words, hex) — click any word</div>
              <MatrixGrid
                matrix={current.matrix}
                changed={current.changed}
                stepKey={index}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
              />

              {activeFormula && (
                <div className="formula-box">
                  <span>Word [{selR}, {selC}]:</span> <code>{activeFormula}</code>
                </div>
              )}
            </div>

            <div className="panel">
              <div className="eyebrow">How it works</div>
              <div className="why-box">
                <strong>Why this step?</strong>
                <span>{current.why}</span>
              </div>
              <div className="why-box">
                <strong>State layout (4×4 × 32-bit)</strong>
                <span>
                  Row 0: constants (<code>expand 32-byte k</code>) · Rows 1–2: 256-bit key ·
                  Row 3: block counter + 96-bit nonce.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="player">
        <button type="button" onClick={() => { setPlaying(false); setIndex(0); }}>«</button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setIndex((i) => Math.max(0, i - 1)); }}
          disabled={index === 0}
        >
          ‹ Back
        </button>
        <button type="button" className="play" onClick={() => setPlaying((p) => !p)}>
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setIndex((i) => Math.min(steps.length - 1, i + 1)); }}
          disabled={index >= steps.length - 1}
        >
          Next ›
        </button>
        <button type="button" onClick={() => { setPlaying(false); setIndex(steps.length - 1); }}>»</button>

        <input
          type="range"
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={index}
          onChange={(e) => { setPlaying(false); setIndex(Number(e.target.value)); }}
        />

        <label className="speed-control">
          Speed
          <select value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))}>
            <option value={1300}>0.5x</option>
            <option value={700}>1x</option>
            <option value={350}>2x</option>
          </select>
        </label>

        <span className="counter">
          {steps.length ? `${index + 1} / ${steps.length}` : "0 / 0"}
        </span>
      </div>
    </div>
  );
}