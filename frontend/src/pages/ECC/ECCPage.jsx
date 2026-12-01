
import { useEffect, useState } from "react";
import "./ECC.css";

const API_URL = "http://localhost:8080/api/ecc/steps";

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

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          a: Number(a),
          b: Number(b),
          p: Number(p),
          pointP: {
            x: Number(px),
            y: Number(py),
          },
          pointQ: {
            x: Number(qx),
            y: Number(qy),
          },
          operation,
          scalar: Number(scalar),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.detail ||
          "Error calculating ECC."
        );
      }

      setCurvePoints(data.curvePoints || []);
      setSteps(data.steps || []);
      setResult(data.result || null);
      setIndex(0);

    } catch (err) {
      setError(
        err.message ||
        "Cannot connect to Spring Boot backend."
      );

      setCurvePoints([]);
      setSteps([]);
      setResult(null);

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    calculate();
  }, []);

  useEffect(() => {
    if (!playing || steps.length === 0) return;

    const timer = setInterval(() => {
      setIndex((previous) => {
        if (previous < steps.length - 1) {
          return previous + 1;
        }

        setPlaying(false);
        return previous;
      });
    }, speed);

    return () => clearInterval(timer);
  }, [playing, steps.length, speed]);

  const current = steps[index];

  const modulus = Number(p);
  const maxCoordinate = Math.max(1, modulus - 1);

  const positionX = (value) =>
    35 + (value / maxCoordinate) * 430;

  const positionY = (value) =>
    465 - (value / maxCoordinate) * 430;

  const isP = (x, y) =>
    Number(px) === x && Number(py) === y;

  const isQ = (x, y) =>
    operation === "ADD" &&
    Number(qx) === x &&
    Number(qy) === y;

  const isResult = (x, y) =>
    result &&
    !result.infinity &&
    result.x === x &&
    result.y === y;

  const gridCount = Math.min(
    Math.max(modulus, 1),
    18
  );

  const gridLines = Array.from(
    { length: gridCount },
    (_, i) =>
      35 +
      (i / Math.max(1, gridCount - 1)) * 430
  );

  return (
    <div className="page">

      <main className="container">

        {/* INTRODUCTION */}

        <div className="eyebrow">
          CRYPTOGRAPHY · MATHEMATICS · VISUALIZATION
        </div>

        <h1>Elliptic Curve Cryptography</h1>

        <p className="subtitle">
          Explore elliptic curve operations step by step
          through interactive mathematical visualization.
        </p>

        {/* INPUT PARAMETERS */}

        <form
          className="controls-bar"
          onSubmit={calculate}
        >

          <div className="input-group">
            <label>Curve parameter a</label>

            <input
              type="number"
              value={a}
              onChange={(e) => setA(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Curve parameter b</label>

            <input
              type="number"
              value={b}
              onChange={(e) => setB(e.target.value)}
              required
            />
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
              <input
                type="number"
                value={px}
                onChange={(e) => setPx(e.target.value)}
                required
                placeholder="X"
              />

              <input
                type="number"
                value={py}
                onChange={(e) => setPy(e.target.value)}
                required
                placeholder="Y"
              />
            </div>
          </div>

          <div className="input-group">
            <label>Point Q (x, y)</label>

            <div className="point-input">
              <input
                type="number"
                value={qx}
                onChange={(e) => setQx(e.target.value)}
                required
                placeholder="X"
              />

              <input
                type="number"
                value={qy}
                onChange={(e) => setQy(e.target.value)}
                required
                placeholder="Y"
              />
            </div>
          </div>

          <div className="input-group">
            <label>Operation</label>

            <select
              value={operation}
              onChange={(e) => setOperation(e.target.value)}
            >
              <option value="ADD">Point Addition</option>
              <option value="DOUBLE">Point Doubling</option>
              <option value="MULTIPLY">Scalar Multiplication</option>
            </select>
          </div>

          <div className="input-group">
            <label>Scalar k</label>

            <input
              type="number"
              min="0"
              value={scalar}
              onChange={(e) => setScalar(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="primary"
            disabled={loading}
          >
            {loading ? "Calculating..." : "Calculate ECC"}
          </button>

        </form>

        {/* EQUATION */}

        <section className="equation-card">

          <div>
            <div className="eyebrow">
              ELLIPTIC CURVE EQUATION
            </div>

            <div className="equation">
              y² = x³ + {a}x + {b} mod {p}
            </div>
          </div>

          <div className="equation-status">
            <span className="status-dot"></span>
            Finite Field GF({p})
          </div>

        </section>

        {/* ERROR */}

        {error && (
          <div className="error-box">
            {error}
          </div>
        )}

        {/* MAIN LAYOUT */}

        <div className="grid-layout">

          {/* GRAPH */}

          <section className="panel graph-panel">

            <div className="panel-header">

              <div>
                <div className="eyebrow">
                  VISUAL REPRESENTATION
                </div>

                <h2>Elliptic Curve</h2>
              </div>

              <span className="count-badge">
                {curvePoints.length} points
              </span>

            </div>

            <div className="graph-container">

              <svg
                viewBox="0 0 500 500"
                className="curve-svg"
              >

                {/* GRID */}

                {gridLines.map((value, i) => (
                  <g key={i}>
                    <line
                      x1={value}
                      y1="35"
                      x2={value}
                      y2="465"
                      className="grid-line"
                    />

                    <line
                      x1="35"
                      y1={value}
                      x2="465"
                      y2={value}
                      className="grid-line"
                    />
                  </g>
                ))}

                {/* AXES */}

                <line
                  x1="35"
                  y1="465"
                  x2="475"
                  y2="465"
                  className="axis"
                />

                <line
                  x1="35"
                  y1="465"
                  x2="35"
                  y2="25"
                  className="axis"
                />

                <text
                  x="475"
                  y="488"
                  className="axis-label"
                >
                  X
                </text>

                <text
                  x="15"
                  y="25"
                  className="axis-label"
                >
                  Y
                </text>

                {/* CURVE POINTS */}

                {curvePoints.map((point, i) => {

                  const selectedP = isP(
                    point.x,
                    point.y
                  );

                  const selectedQ = isQ(
                    point.x,
                    point.y
                  );

                  const selectedR = isResult(
                    point.x,
                    point.y
                  );

                  let pointClass = "curve-point";

                  if (selectedR) {
                    pointClass = "result-point";
                  } else if (selectedP) {
                    pointClass = "point-p";
                  } else if (selectedQ) {
                    pointClass = "point-q";
                  }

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

            {/* GRAPH LEGEND */}

            <div className="legend">

              <span>
                <i className="legend-p"></i>
                Point P
              </span>

              <span>
                <i className="legend-q"></i>
                Point Q
              </span>

              <span>
                <i className="legend-r"></i>
                Result R
              </span>

              <span>
                <i className="legend-normal"></i>
                Curve points
              </span>

            </div>

            <div className="graph-info">
              <span>
                y² = x³ + ax + b mod p
              </span>

              <span>
                GF({p})
              </span>
            </div>

          </section>

          {/* OPERATION DETAILS */}

          <section className="panel details-panel">

            <div className="eyebrow">
              OPERATION DETAILS
            </div>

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

            {/* POINT INFORMATION */}

            <div className="point-details">

              <div className="point-card">
                <span>POINT P</span>

                <strong>
                  ({px}, {py})
                </strong>
              </div>

              {operation === "ADD" && (
                <div className="point-card">
                  <span>POINT Q</span>

                  <strong>
                    ({qx}, {qy})
                  </strong>
                </div>
              )}

              {operation === "MULTIPLY" && (
                <div className="point-card">
                  <span>SCALAR k</span>

                  <strong>{scalar}</strong>
                </div>
              )}

            </div>

            {/* RESULT */}

            <div className="result-card">

              <span>FINAL RESULT</span>

              {result ? (
                <strong>
                  {result.infinity
                    ? "Point at Infinity (O)"
                    : `(${result.x}, ${result.y})`}
                </strong>
              ) : (
                <strong>
                  Waiting for calculation...
                </strong>
              )}

            </div>

            <div className="step-divider"></div>

            {/* CURRENT STEP */}

            <div className="eyebrow">
              CURRENT STEP
            </div>

            {current ? (
              <>

                <div className="step-number">
                  STEP {index + 1} / {steps.length}
                </div>

                <h3 className="step-title">
                  {current.title}
                </h3>

                <p className="step-note">
                  {current.note}
                </p>

                <div className="formula-box">

                  <span>
                    MATHEMATICAL FORMULA
                  </span>

                  <code>
                    {current.formula}
                  </code>

                </div>

                <div className="why-box">

                  <strong>Explanation</strong>

                  <p>{current.why}</p>

                </div>

              </>
            ) : (
              <p>
                No calculation steps available.
              </p>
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
              disabled={!steps.length}
              onClick={() => {
                if (index === steps.length - 1 && !playing) {
                  setIndex(0);
                }

                setPlaying((previous) => !previous);
              }}
            >
              {playing ? "Ⅱ Pause" : "▶ Play"}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIndex((i) =>
                  Math.min(steps.length - 1, i + 1)
                );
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

          {/* TIMELINE */}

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

          {/* SPEED */}

          <div className="speed-control">
            <label>Speed</label>

            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              <option value={1500}>0.5x</option>
              <option value={1000}>1x</option>
              <option value={500}>2x</option>
            </select>
          </div>

          {/* COUNTER */}

          <span className="counter">
            {steps.length
              ? `${index + 1} / ${steps.length}`
              : "0 / 0"}
          </span>

        </section>

        {/* FOOTER */}

        <footer className="footer">
          Elliptic Curve Cryptography Visualizer
          · Educational Project
        </footer>

      </main>
    </div>
  );
}



