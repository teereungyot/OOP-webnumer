import React, { useState } from "react";
import { create, all } from "mathjs";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip,
} from "chart.js";

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip
);

const math = create(all, {});

export default function OnePoint() {
  // ex หา root ของ x^3 - x - 2 = 0 -> g(x) = (x + 2)^(1/3)
  const [gx, setGx] = useState("(x + 2)^(1/3)");
  const [x0, setX0] = useState(1.5);
  const [tol, setTol] = useState(1e-6);
  const [maxIter, setMaxIter] = useState(50);

  const [rows, setRows] = useState([]);
  const [root, setRoot] = useState(null);
  const [msg, setMsg] = useState("");

  const g = (x) => {
    try { return math.evaluate(gx, { x }); } catch { return NaN; }
  };
  const f = (x) => {   // ใช้สร้างกราฟและเช็คหยุด
    const gxVal = g(x);
    return isFinite(gxVal) ? gxVal - x : NaN; // f(x)=g(x)-x
  };
  const gPrimeNumeric = (x) => {
    const h = 1e-6;
    const gh1 = g(x + h), gh2 = g(x - h);
    if (!isFinite(gh1) || !isFinite(gh2)) return NaN;
    return (gh1 - gh2) / (2 * h);
  };

  const solve = (e) => {
    e?.preventDefault();
    setRows([]); setRoot(null); setMsg("");

    let curr = Number(x0);
    const eps = Number(tol);
    const N = Number(maxIter);
    if (!isFinite(curr)) { setMsg("ค่า x0 ไม่ถูกต้อง"); return; }

    const table = [];
    let prev = null;

    // One-Point: x_{k+1} = g(x_k)
    for (let k = 1; k <= N; k++) {
      prev = curr;
      const next = g(prev);
      if (!isFinite(next)) { setMsg("g(x) ให้ค่าไม่เป็นตัวเลข/ไม่สิ้นสุด"); break; }

      const err = k === 1 ? null : Math.abs((next - prev) / (next || 1));
      table.push({
        k, xk: prev, xk1: next, fxk1: f(next),
        err, gprime: gPrimeNumeric(prev),
      });

      curr = next;
      if ((err !== null && err < eps) || Math.abs(f(curr)) < eps) {
        setRows(table); setRoot(curr); return;
      }
    }
    setRows(table); setRoot(isFinite(curr) ? curr : null);
  };

  const clearAll = () => { setRows([]); setRoot(null); setMsg(""); };

  // เซ็ตกราฟ : plot f(x)=g(x)-x, y=0, root, x0 
  const getChartData = () => {
    const hasRows = rows.length > 0;
    const xr = hasRows ? rows.at(-1).xk1 : Number(x0);
    const xl = Number(x0);
    const center = isFinite(xr) ? xr : xl;
    const span = Math.max(1, Math.abs(xr - xl) || 1);
    const left = center - 1.5 * span;
    const right = center + 1.5 * span;

    const N = 250;
    const step = (right - left) / (N - 1);
    const pts = Array.from({ length: N }, (_, i) => left + i * step)
      .map((x) => ({ x, y: f(x) }))
      .filter((p) => isFinite(p.y));

    const datasets = [
      {
        label: "f(x) = g(x) - x",
        data: pts,
        borderColor: "#ffffff",
        backgroundColor: "rgba(255,255,255,.08)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.12,
        fill: false,
      },
      {
        label: "y = 0",
        data: [{ x: left, y: 0 }, { x: right, y: 0 }],
        borderColor: "#666",
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        borderDash: [6, 6],
      },
    ];

    // จุดเริ่ม x0
    if (isFinite(Number(x0))) {
      datasets.push({
        label: `x0 (${Number(x0).toFixed(4)})`,
        data: [{ x: Number(x0), y: 0 }],
        borderColor: "#22c55e",
        backgroundColor: "#22c55e",
        pointRadius: 6,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }
    // จุดราก
    if (root !== null && isFinite(root)) {
      datasets.push({
        label: `Root (${root.toFixed(6)})`,
        data: [{ x: root, y: 0 }],
        borderColor: "#ff0037ff",
        backgroundColor: "#ff0037ff",
        pointRadius: 8,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }

    return { datasets };
  };

  const chartOptions = {
    responsive: true,
    interaction: { intersect: false, mode: "nearest" },
    plugins: {
      legend: {
        position: "top",
        labels: { filter: (it) => it.text !== "y = 0" },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            if (ctx.dataset.label.startsWith("f(")) return null;
            if (ctx.dataset.label === "f(x) = g(x) - x") {
              return `f(${ctx.parsed.x.toFixed(4)}) = ${ctx.parsed.y.toFixed(4)}`;
            }
            return `${ctx.dataset.label}: x=${ctx.parsed.x.toFixed(6)}`;
          },
        },
      },
    },
    scales: {
      x: {
        type: "linear",
        position: "bottom",
        title: { display: true, text: "x", color: "#fff" },
        grid: { color: "rgba(255,255,255,.12)" },
        ticks: { color: "#fff" },
      },
      y: {
        title: { display: true, text: "f(x) = g(x) - x", color: "#fff" },
        grid: { color: "rgba(255,255,255,.12)" },
        ticks: { color: "#fff" },
      },
    },
  };

  return (
    <div className="nm-container">
      <h1 className="nm-title">One Point Iteration (Fixed-Point)</h1>

      {/* สูตร/แนวคิด */}
      <div className="nm-card" style={{ marginBottom: 12 }}>
        <div style={{ lineHeight: 1.65 }}>
          <b>เกณฑ์หยุด:</b> <code>|(xᵏ⁺¹ − xᵏ) / xᵏ⁺¹| &lt; tol</code> หรือ <code>|f(xᵏ⁺¹)| &lt; tol</code><br/>
          <b>เงื่อนไขลู่เข้า (โดยย่อ):</b> ใกล้รากถ้า <code>|g′(x)| &lt; 1</code> มักลู่เข้า
        </div>
      </div>

      {/* ฟอร์ม */}
      <form className="nm-card nm-form" onSubmit={solve}>
        <div className="nm-grid">
          <label className="nm-field">
            <span>g(x)</span>
            <input
              value={gx}
              onChange={(e) => setGx(e.target.value)}
              placeholder="ตัวอย่าง: (x + 2)^(1/3), cos(x), 1 + 3/x ฯลฯ"
            />
          </label>
          <label className="nm-field">
            <span>x0 (ค่าเริ่มต้น)</span>
            <input type="number" step="any" value={x0}
                   onChange={(e) => setX0(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>tolerance</span>
            <input type="number" step="any" value={tol}
                   onChange={(e) => setTol(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>max iterations</span>
            <input type="number" value={maxIter}
                   onChange={(e) => setMaxIter(e.target.value)} />
          </label>
        </div>
        <div className="nm-actions">
          <button className="nm-btn primary" type="submit">คำนวณ</button>
          <button className="nm-btn" type="button" onClick={clearAll}>ล้าง</button>
        </div>
        {msg && <div className="nm-alert">{msg}</div>}
      </form>

      {/* สรุปผล */}
      {root !== null && !msg && (
        <div className="nm-card">
          <h2 className="nm-subtitle">ผลลัพธ์</h2>
          <p>ค่ารากโดยประมาณ: <b>{root}</b></p>
          <p>f(root) = g(root) - root = <b>{f(root).toFixed(8)}</b></p>
          <p>จำนวนรอบ: <b>{rows.length}</b></p>
        </div>
      )}

      {/* ตาราง */}
      {rows.length > 0 && (
        <div className="nm-card nm-table-wrap">
          <h2 className="nm-subtitle">ตาราง Iteration</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>k</th>
                  <th>xₖ</th>
                  <th>xₖ₊₁ = g(xₖ)</th>
                  <th>f(xₖ₊₁)=g(xₖ₊₁)-xₖ₊₁</th>
                  <th>Error (%)</th>
                  <th>ประมาณ g′(xₖ)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k}>
                    <td>{r.k}</td>
                    <td>{r.xk}</td>
                    <td>{r.xk1}</td>
                    <td>{isFinite(r.fxk1) ? r.fxk1.toFixed(8) : "-"}</td>
                    <td>{r.err === null ? "-" : (r.err * 100).toFixed(6)}</td>
                    <td>{isFinite(r.gprime) ? r.gprime.toFixed(6) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 8 }}>
            เกณฑ์ลู่เข้าโดยย่อ: ใกล้รากถ้า |g′(x)| &lt; 1 จะมีแนวโน้มลู่เข้า
          </div>
        </div>
      )}

      {/* กราฟ */}
      {rows.length > 0 && (
        <div className="nm-card">
          <h2 className="nm-subtitle">กราฟ f(x)=g(x)-x และตำแหน่งราก</h2>
          <div style={{ height: "400px", position: "relative" }}>
            <Line data={getChartData()} options={chartOptions} />
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: "#ccc" }}>
            <p>🔴 จุดสีแดง = ราก (Root)</p>
            <p>🟢 จุดสีเขียว = จุดเริ่ม x0</p>
            <p>⚪ เส้นขาว = กราฟ f(x)=g(x)-x</p>
          </div>
        </div>
      )}
    </div>
  );
}
