import { useEffect, useState } from "react";
import "./ECC.css";

const API_URL = "http://localhost:8080/api/ecc";

function mod(n, m) {
  return ((n % m) + m) % m;
}

function modInverse(a, p) {
  let t = 0;
  let newT = 1;
  let r = mod(p, p);
  let newR = mod(a, p);

  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }

  if (r > 1) return null;
  return mod(t, p);
}

function computeCurvePoints(a, b, p) {
  if (p <= 2) return [];
  const points = [];
  for (let x = 0; x < p; x++) {
    const rhs = mod(x * x * x + a * x + b, p);
    for (let y = 0; y < p; y++) {
      if (mod(y * y, p) === rhs) {
        points.push({ x, y });
      }
    }
  }
  return points;
}

function addEccPoints(p1, p2, a, p) {
  if (!p1 || p1.infinity) return p2 || { infinity: true };
  if (!p2 || p2.infinity) return p1;

  const x1 = mod(p1.x, p);
  const y1 = mod(p1.y, p);
  const x2 = mod(p2.x, p);
  const y2 = mod(p2.y, p);

  if (x1 === x2 && mod(y1 + y2, p) === 0) {
    return { infinity: true, formula: "P + (-P) = O", note: "Puncte opuse" };
  }

  let lambda;
  let formula;
  let note;

  if (x1 === x2 && y1 === y2) {
    const num = mod(3 * x1 * x1 + a, p);
    const den = mod(2 * y1, p);
    const inv = modInverse(den, p);
    if (inv === null) return { infinity: true, formula: "2y ≡ 0 (mod p)", note: "Tangentă verticală" };
    lambda = mod(num * inv, p);
    formula = `λ = (3·${x1}² + ${a}) / (2·${y1}) mod ${p} = ${lambda}`;
    note = "Dublare de punct";
  } else {
    const num = mod(y2 - y1, p);
    const den = mod(x2 - x1, p);
    const inv = modInverse(den, p);
    if (inv === null) return { infinity: true, formula: "x₂ ≡ x₁ (mod p)", note: "Dreaptă verticală" };
    lambda = mod(num * inv, p);
    formula = `λ = (${y2} - ${y1}) / (${x2} - ${x1}) mod ${p} = ${lambda}`;
    note = "Adunare de puncte distincte";
  }

  const x3 = mod(lambda * lambda - x1 - x2, p);
  const y3 = mod(lambda * (x1 - x3) - y1, p);

  return { x: x3, y: y3, infinity: false, lambda, formula, note };
}

function buildLocalFallback({ a, b, p, pointP, pointQ, operation, scalar }) {
  const curvePoints = computeCurvePoints(a, b, p);
  const steps = [];
  let result = { infinity: true };

  if (operation === "DOUBLE") {
    const sum = addEccPoints(pointP, pointP, a, p);
    result = { x: sum.x, y: sum.y, infinity: Boolean(sum.infinity) };
    steps.push(
      {
        title: "Punctul inițial P",
        note: `Se pornește de la P = (${pointP.x}, ${pointP.y}) în GF(${p}).`,
        formula: "R = 2 · P",
        why: "Dublarea calculează tangenta la curbă în P și reflectă intersecția peste axa X."
      },
      {
        title: "Calculul pantei λ și al rezultatului",
        note: sum.note || "Dublare completă.",
        formula: sum.formula || "x₃ = λ² - 2x₁, y₃ = λ(x₁ - x₃) - y₁",
        why: result.infinity
          ? "Tangenta este verticală, deci rezultatul este punctul la infinit O."
          : `Noul punct este R = (${result.x}, ${result.y}).`
      }
    );
  } else if (operation === "MULTIPLY") {
    const k = Math.max(0, Math.floor(scalar));
    let acc = { infinity: true };
    steps.push({
      title: "Inițializare acumulator",
      note: `Calculăm ${k} · P folosind adunări succesive.`,
      formula: "R = O",
      why: "Elementul neutru al grupului pe curba eliptică este punctul la infinit."
    });

    for (let i = 1; i <= k; i++) {
      const next = addEccPoints(acc, pointP, a, p);
      acc = { x: next.x, y: next.y, infinity: Boolean(next.infinity) };
      steps.push({
        title: `Pasul ${i}: R + P`,
        note: acc.infinity ? "Acumulatorul devine O." : `Acumulatorul devine (${acc.x}, ${acc.y}).`,
        formula: next.formula || "R = R + P",
        why: "Înmulțirea scalară se reduce la o secvență de adunări și dublări."
      });
    }

    result = acc;
  } else {
    const sum = addEccPoints(pointP, pointQ, a, p);
    result = { x: sum.x, y: sum.y, infinity: Boolean(sum.infinity) };
    steps.push(
      {
        title: "Punctele P și Q",
        note: `Se adună P = (${pointP.x}, ${pointP.y}) cu Q = (${pointQ.x}, ${pointQ.y}).`,
        formula: "R = P + Q",
        why: "Se determină dreapta secantă prin P și Q în aritmetică modulară."
      },
      {
        title: "Intersecția și reflexia",
        note: sum.note || "Adunare completă.",
        formula: sum.formula || "x₃ = λ² - x₁ - x₂, y₃ = λ(x₁ - x₃) - y₁",
        why: result.infinity
          ? "Punctele sunt opuse, deci rezultatul este O."
          : `Rezultatul final este R = (${result.x}, ${result.y}).`
      }
    );
  }

  return { curvePoints, steps, result };
}

export default function App() {
  const [a, setA] = useState("2");
  const [b, setB] = useState("2");
  const [p, setP] = useState("17");

  const [px, setPx] = useState("5");
  const [py, setPy] = useState("1");
  const [qx, setQx] = useState("6");
  const [qy, setQy] = useState("3");

  const [operation, setOperation] = useState("ADD");
  const [scalar, setScalar] = useState("3");

  const [curvePoints, setCurvePoints] = useState([]);
  const [steps, setSteps] = useState([]);
  const [result, setResult] = useState(null);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function calculate(e) {
    if (e) e.preventDefault();

    setLoading(true);
    setPlaying(false);
    setError("");
    setIndex(0);
    setResult(null);

    const payload = {
      a: Number(a),
      b: Number(b),
      p: Number(p),
      pointP: { x: Number(px), y: Number(py) },
      pointQ: { x: Number(qx), y: Number(qy) },
      operation,
      scalar: Number(scalar)
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.detail || "Error calculating ECC.");
      }

      const normalizedSteps = (data.steps || []).map((s, idx) => ({
        title: s.title || `Step ${idx + 1}`,
        note: s.note || "",
        formula: s.formula || "",
        why: s.why || ""
      }));

      setCurvePoints(data.curvePoints || []);
      setSteps(normalizedSteps);
      setResult(data.result || null);
      setIndex(0);
    } catch (err) {
      const fallback = buildLocalFallback(payload);
      setError(
        `${err.message || "Cannot connect to Spring Boot backend."} (Folosesc calcul local de rezervă)`
      );
      setCurvePoints(fallback.curvePoints);
      setSteps(fallback.steps);
      setResult(fallback.result);
      setIndex(0);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    calculate();
    
  }, []);

  useEffect(() => {
    if (!playing || steps.length <= 1) return;

    const timer = setInterval(() => {
      setIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, speed);

    return () => clearInterval(timer);
  }, [playing, steps.length, speed]);

  useEffect(() => {
    if (playing && steps.length > 0 && index >= steps.length - 1) {
      setPlaying(false);
    }
  }, [playing, index, steps.length]);

  const handlePlayToggle = () => {
    if (!steps.length) return;

    if (playing) {
      setPlaying(false);
      return;
    }

    if (index >= steps.length - 1) {
      setIndex(0);
    }
    setPlaying(true);
  };

  const current = steps[index];

  const modulus = Number(p);
  const maxCoordinate = Math.max(1, modulus - 1);

  const positionX = (value) => 35 + (value / maxCoordinate) * 430;
  const positionY = (value) => 465 - (value / maxCoordinate) * 430;

  const isP = (x, y) => Number(px) === x && Number(py) === y;
  const isQ = (x, y) => operation === "ADD" && Number(qx) === x && Number(qy) === y;
  const isResult = (x, y) =>
    result && !result.infinity && Number(result.x) === x && Number(result.y) === y;

  const gridCount = Math.min(Math.max(modulus, 1), 18);
  const gridLines = Array.from(
    { length: gridCount },
    (_, i) => 35 + (i / Math.max(1, gridCount - 1)) * 430
  );

  return (
    <div className="page">
      <main className="container">
        <div className="eyebrow">CRYPTOGRAPHY · MATHEMATICS · VISUALIZATION</div>
        <h1>Elliptic Curve Cryptography</h1>
        <p className="subtitle">
          Explore elliptic curve operations step by step through interactive mathematical visualization.
        </p>

        <form className="controls-bar" onSubmit={calculate}>
          <div className="input-group">
            <label>Curve parameter a</label>
            <input type="number" value={a} onChange={(e) => setA(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>Curve parameter b</label>
            <input type="number" value={b} onChange={(e) => setB(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>Prime modulus p</label>
            <input
              type="number"
              min="3"
              max="101"
              value={p}
              onChange={(e) => setP(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Point P (x, y)</label>
            <div className="point-input">
              <input type="number" value={px} onChange={(e) => setPx(e.target.value)} required placeholder="X" />
              <input type="number" value={py} onChange={(e) => setPy(e.target.value)} required placeholder="Y" />
            </div>
          </div>

          <div className="input-group">
            <label>Point Q (x, y)</label>
            <div className="point-input">
              <input type="number" value={qx} onChange={(e) => setQx(e.target.value)} required placeholder="X" />
              <input type="number" value={qy} onChange={(e) => setQy(e.target.value)} required placeholder="Y" />
            </div>
          </div>

          <div className="input-group">
            <label>Operation</label>
            <select value={operation} onChange={(e) => setOperation(e.target.value)}>
              <option value="ADD">Point Addition</option>
              <option value="DOUBLE">Point Doubling</option>
              <option value="MULTIPLY">Scalar Multiplication</option>
            </select>
          </div>

          <div className="input-group">
            <label>Scalar k</label>
            <input type="number" min="0" value={scalar} onChange={(e) => setScalar(e.target.value)} />
          </div>

          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Calculating..." : "Calculate ECC"}
          </button>
        </form>

        <section className="equation-card">
          <div>
            <div className="eyebrow">ELLIPTIC CURVE EQUATION</div>
            <div className="equation">y² = x³ + {a}x + {b} mod {p}</div>
          </div>
          <div className="equation-status">
            <span className="status-dot"></span>
            Finite Field GF({p})
          </div>
        </section>

        {error && <div className="error-box">{error}</div>}

        <div className="grid-layout">
          <section className="panel graph-panel">
            <div className="panel-header">
              <div>
                <div className="eyebrow">VISUAL REPRESENTATION</div>
                <h2>Elliptic Curve</h2>
              </div>
              <span className="count-badge">{curvePoints.length} points</span>
            </div>

            <div className="graph-container">
              <svg viewBox="0 0 500 500" className="curve-svg">
                {gridLines.map((value, i) => (
                  <g key={i}>
                    <line x1={value} y1="35" x2={value} y2="465" className="grid-line" />
                    <line x1="35" y1={value} x2="465" y2={value} className="grid-line" />
                  </g>
                ))}

                <line x1="35" y1="465" x2="475" y2="465" className="axis" />
                <line x1="35" y1="465" x2="35" y2="25" className="axis" />
                <text x="475" y="488" className="axis-label">X</text>
                <text x="15" y="25" className="axis-label">Y</text>

                {curvePoints.map((point, i) => {
                  const selectedP = isP(point.x, point.y);
                  const selectedQ = isQ(point.x, point.y);
                  const selectedR = isResult(point.x, point.y);

                  let pointClass = "curve-point";
                  if (selectedR) pointClass = "result-point";
                  else if (selectedP) pointClass = "point-p";
                  else if (selectedQ) pointClass = "point-q";

                  return (
                    <g key={i}>
                      <circle
                        cx={positionX(point.x)}
                        cy={positionY(point.y)}
                        r={selectedR ? 8 : 5}
                        className={pointClass}
                      />
                      {(selectedP || selectedQ || selectedR) && (
                        <text
                          x={positionX(point.x) + 10}
                          y={positionY(point.y) - 10}
                          className="point-label"
                        >
                          {selectedR
                            ? "R"
                            : selectedP && selectedQ
                            ? "P / Q"
                            : selectedP
                            ? "P"
                            : "Q"}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="legend">
              <span><i className="legend-p"></i>Point P</span>
              <span><i className="legend-q"></i>Point Q</span>
              <span><i className="legend-r"></i>Result R</span>
              <span><i className="legend-normal"></i>Curve points</span>
            </div>

            <div className="graph-info">
              <span>y² = x³ + ax + b mod p</span>
              <span>GF({p})</span>
            </div>
          </section>

          <section className="panel details-panel">
            <div className="eyebrow">OPERATION DETAILS</div>
            <h2>
              {operation === "ADD"
                ? "Point Addition"
                : operation === "DOUBLE"
                ? "Point Doubling"
                : "Scalar Multiplication"}
            </h2>

            <div className="operation-formula">
              {operation === "ADD"
                ? "P + Q = R"
                : operation === "DOUBLE"
                ? "P + P = 2P"
                : `${scalar}P = R`}
            </div>

            <div className="point-details">
              <div className="point-card">
                <span>POINT P</span>
                <strong>({px}, {py})</strong>
              </div>

              {operation === "ADD" && (
                <div className="point-card">
                  <span>POINT Q</span>
                  <strong>({qx}, {qy})</strong>
                </div>
              )}

              {operation === "MULTIPLY" && (
                <div className="point-card">
                  <span>SCALAR k</span>
                  <strong>{scalar}</strong>
                </div>
              )}
            </div>

            <div className="result-card">
              <span>FINAL RESULT</span>
              {result ? (
                <strong>
                  {result.infinity ? "Point at Infinity (O)" : `(${result.x}, ${result.y})`}
                </strong>
              ) : (
                <strong>Waiting for calculation...</strong>
              )}
            </div>

            <div className="step-divider"></div>

            <div className="eyebrow">CURRENT STEP</div>

            {current ? (
              <>
                <div className="step-number">STEP {index + 1} / {steps.length}</div>
                <h3 className="step-title">{current.title}</h3>
                <p className="step-note">{current.note}</p>

                <div className="formula-box">
                  <span>MATHEMATICAL FORMULA</span>
                  <code>{current.formula}</code>
                </div>

                <div className="why-box">
                  <strong>Explanation</strong>
                  <p>{current.why}</p>
                </div>
              </>
            ) : (
              <p>No calculation steps available.</p>
            )}
          </section>
        </div>

        <section className="player">
          <div className="player-buttons">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIndex(0);
              }}
              title="First step"
            >
              «
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.max(0, i - 1));
              }}
              disabled={index === 0}
            >
              ‹ Back
            </button>

            <button
              type="button"
              className="play"
              disabled={steps.length === 0}
              onClick={handlePlayToggle}
            >
              {playing ? "Ⅱ Pause" : "▶ Play"}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.min(steps.length - 1, i + 1));
              }}
              disabled={index >= steps.length - 1}
            >
              Next ›
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIndex(Math.max(0, steps.length - 1));
              }}
              title="Last step"
            >
              »
            </button>
          </div>

          <input
            className="timeline"
            type="range"
            min="0"
            max={Math.max(0, steps.length - 1)}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
          />

          <div className="speed-control">
            <label>Speed</label>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              <option value={1500}>0.5x</option>
              <option value={1000}>1x</option>
              <option value={500}>2x</option>
            </select>
          </div>

          <span className="counter">
            {steps.length ? `${index + 1} / ${steps.length}` : "0 / 0"}
          </span>
        </section>

        <footer className="footer">
          Elliptic Curve Cryptography Visualizer · Educational Project
        </footer>
      </main>
    </div>
  );
}


