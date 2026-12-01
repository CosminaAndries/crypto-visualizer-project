import { useEffect, useMemo, useState } from "react";
import './AES.css';
const API_URL = "http://localhost:8080/api/aes/steps";

function MatrixGrid({ matrix, changed = [], operation = "", stepKey = 0, selectedCell, onSelectCell }) {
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
          const animClass = !isChanged
            ? ""
            : operation === "ShiftRows"
            ? "changed shift-anim"
            : "changed";

          return (
            <button
              type="button"
              key={`${stepKey}-${r}-${c}-${val}`}
              onClick={() => onSelectCell && onSelectCell([r, c])}
              className={`cell ${animClass} ${isSelected ? "selected" : ""}`}
              title={`Row ${r}, Col ${c}: 0x${val}`}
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
  const [plaintext, setPlaintext] = useState("Two One Nine Two");
  const [secretKey, setSecretKey] = useState("Thats my Kung Fu");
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
        body: JSON.stringify({ plaintext, key: secretKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.detail || "Eroare la calcularea pașilor.");
      }
      setResponseMeta({
        paddedInputHex: data.paddedInputHex,
        keyHex: data.keyHex,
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
        <h1>AES-128 Block Cipher</h1>
        <p className="subtitle">
          Every round and transformation is computed on the backend and stepped through one at a time.
        </p>

        <form className="controls-bar" onSubmit={fetchSteps}>
          <label>
            Plaintext (≤ 16 bytes)
            <input
              value={plaintext}
              onChange={(e) => setPlaintext(e.target.value)}
              placeholder="Two One Nine Two"
            />
          </label>
          <label>
            Key (16 bytes)
            <input
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="Thats my Kung Fu"
            />
          </label>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Computing..." : "Compute steps"}
          </button>
        </form>

        {responseMeta && (
          <div className="summary-strip">
            <div>
              <span>Input (hex):</span> <code>{responseMeta.paddedInputHex}</code>
            </div>
            <div>
              <span>Key (hex):</span> <code>{responseMeta.keyHex}</code>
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

              <div className="eyebrow">4×4 State Matrix (Hex) — click any cell to inspect</div>
              <MatrixGrid
                matrix={current.matrix}
                changed={current.changed}
                operation={current.operation}
                stepKey={index}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
              />

              {activeFormula && (
                <div className="formula-box">
                  <span>
                    Cell [{selR}, {selC}]:
                  </span>{" "}
                  <code>{activeFormula}</code>
                </div>
              )}
            </div>

            <div className="panel">
              <div className="eyebrow">How it works</div>
              <div className="why-box">
                <strong>Why this step?</strong>
                <span>{current.why}</span>
              </div>

              {current.roundKey && (
                <div className="why-box">
                  <strong>Round {current.round} Key</strong>
                  <MatrixGrid matrix={current.roundKey} stepKey={`rk-${index}`} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="player">
        <button type="button" onClick={() => { setPlaying(false); setIndex(0); }} title="First step">
          «
        </button>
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
        <button
          type="button"
          onClick={() => { setPlaying(false); setIndex(steps.length - 1); }}
          title="Last step"
        >
          »
        </button>

        <input
          type="range"
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={index}
          onChange={(e) => {
            setPlaying(false);
            setIndex(Number(e.target.value));
          }}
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
