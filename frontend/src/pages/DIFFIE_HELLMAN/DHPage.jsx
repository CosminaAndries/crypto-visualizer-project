import { useEffect, useState } from "react";
import "./DH.css";

const API_URL = "http://localhost:8080/api/dh/steps";

export default function App() {
  const [p, setP] = useState("23");
  const [g, setG] = useState("5");
  const [alicePrivate, setAlicePrivate] = useState("6");
  const [bobPrivate, setBobPrivate] = useState("15");

  const [meta, setMeta] = useState(null);
  const [steps, setSteps] = useState([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);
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
        body: JSON.stringify({ p, g, alicePrivate, bobPrivate }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.detail || "Eroare la calcularea pașilor DH.");
      }
      setMeta({
        p: data.p,
        g: data.g,
        alicePublic: data.alicePublic,
        bobPublic: data.bobPublic,
        sharedSecret: data.sharedSecret,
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
  const actor = current?.activeActor || "";

  return (
    <div className="page">
      <div className="container">
        <div className="eyebrow">CRYPTOGRAPHY, ONE STEP AT A TIME</div>
        <h1>Diffie–Hellman Key Exchange</h1>
        <p className="subtitle">
          Two parties agree on a shared secret over an insecure channel without ever sending it.
        </p>

        <form className="controls-bar" onSubmit={fetchSteps}>
          <label>
            Prime modulus (p)
            <input value={p} onChange={(e) => setP(e.target.value)} />
          </label>
          <label>
            Generator (g)
            <input value={g} onChange={(e) => setG(e.target.value)} />
          </label>
          <label>
            Alice private (a)
            <input value={alicePrivate} onChange={(e) => setAlicePrivate(e.target.value)} />
          </label>
          <label>
            Bob private (b)
            <input value={bobPrivate} onChange={(e) => setBobPrivate(e.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Computing..." : "Compute steps"}
          </button>
        </form>

        {meta && (
          <div className="summary-strip">
            <div>
              <span>Public (p, g):</span> <code>({meta.p}, {meta.g})</code>
            </div>
            <div>
              <span>Alice Public A:</span> <code>{meta.alicePublic}</code>
            </div>
            <div>
              <span>Bob Public B:</span> <code>{meta.bobPublic}</code>
            </div>
            <div>
              <span>Shared Secret S:</span> <code>{meta.sharedSecret}</code>
            </div>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        {current && (
          <div className="grid-layout">
            <div key={index} className="panel panel-animate">
              <div className="step-meta">
                Step {current.step} of {steps.length} · {current.phase}
              </div>
              <h2 className="step-title">{current.title}</h2>
              <p className="step-note">{current.note}</p>

              {/* Parametri publici sus */}
              <div className={`public-banner ${actor === "PUBLIC" ? "active-card" : ""}`}>
                <span>PUBLIC PARAMETERS</span>
                <code>p = {current.p} &nbsp;|&nbsp; g = {current.g}</code>
              </div>

              {/* Arena Alice <-> Network <-> Bob */}
              <div className="dh-arena">
                <div className={`party-card ${actor === "ALICE" || actor === "BOTH" ? "active-card" : ""}`}>
                  <div className="party-header">Alice</div>
                  <div className="kv-row">
                    <span>Private secret (a)</span>
                    <code className="secret-pill">{current.alicePrivate}</code>
                  </div>
                  <div className="kv-row">
                    <span>Public key (A)</span>
                    <code>{current.alicePublic ?? "—"}</code>
                  </div>
                  <div className="kv-row">
                    <span>Shared secret (S)</span>
                    <code className={current.aliceShared ? "shared-pill" : ""}>
                      {current.aliceShared ?? "—"}
                    </code>
                  </div>
                </div>

                <div className={`channel-box ${actor === "TRANSIT" ? "active-transit" : ""}`}>
                  <div className="channel-title">Public Channel</div>
                  {current.step >= 5 ? (
                    <>
                      <div className="packet packet-right">A = {current.alicePublic} ──▶</div>
                      <div className="packet packet-left">◀── B = {current.bobPublic}</div>
                    </>
                  ) : (
                    <div className="channel-idle">Waiting for exchange…</div>
                  )}
                </div>

                <div className={`party-card ${actor === "BOB" || actor === "BOTH" ? "active-card" : ""}`}>
                  <div className="party-header">Bob</div>
                  <div className="kv-row">
                    <span>Private secret (b)</span>
                    <code className="secret-pill">{current.bobPrivate}</code>
                  </div>
                  <div className="kv-row">
                    <span>Public key (B)</span>
                    <code>{current.bobPublic ?? "—"}</code>
                  </div>
                  <div className="kv-row">
                    <span>Shared secret (S)</span>
                    <code className={current.bobShared ? "shared-pill" : ""}>
                      {current.bobShared ?? "—"}
                    </code>
                  </div>
                </div>
              </div>

              <div className="formula-box">
                <span>Calculation:</span> <code>{current.formula}</code>
              </div>
            </div>

            <div className="panel">
              <div className="eyebrow">How it works</div>
              <div className="why-box">
                <strong>Why this step?</strong>
                <span>{current.why}</span>
              </div>
              <div className="why-box">
                <strong>Security intuition</strong>
                <span>
                  An observer sees <code>p = {current.p}</code>, <code>g = {current.g}</code>
                  {current.alicePublic ? <>, <code>A = {current.alicePublic}</code></> : null}
                  {current.bobPublic ? <>, <code>B = {current.bobPublic}</code></> : null}, but cannot
                  compute <code>S</code> without knowing <code>a</code> or <code>b</code>.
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
            <option value={1500}>0.5x</option>
            <option value={900}>1x</option>
            <option value={450}>2x</option>
          </select>
        </label>

        <span className="counter">
          {steps.length ? `${index + 1} / ${steps.length}` : "0 / 0"}
        </span>
      </div>
    </div>
  );
}