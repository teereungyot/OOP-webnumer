// src/components/Secant.jsx
import React, { useMemo, useState } from "react";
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

export default function Secant() {
  const [fx, setFx] = useState("x^3-x-4"); // f(x)
  const [x0, setX0] = useState(1.0);
  const [x1, setX1] = useState(2.0);
  const [tol, setTol] = useState(1e-6);
  const [maxIter, setMaxIter] = useState(50);

  const [rows, setRows] = useState([]); // {k, x0, x1, x2, f0, f1, err}
  const [root, setRoot] = useState(null);
  const [msg, setMsg] = useState("");

  const f = useMemo(() => (x) => {
    try { return math.evaluate(fx, { x }); } catch { return NaN; }
  }, [fx]);

  const solve = (e) => {
    e?.preventDefault();
    setRows([]); setRoot(null); setMsg("");

    let a = Number(x0);
    let b = Number(x1);
    const eps = Number(tol);
    const N = Number(maxIter);

    if (!isFinite(a) || !isFinite(b)) { setMsg("ค่า x0/x1 ไม่ถูกต้อง"); return; }
    if (a === b) { setMsg("x0 และ x1 ต้องต่างกัน"); return; }

    const table = [];
    let fa = f(a), fb = f(b);
    if (!isFinite(fa) || !isFinite(fb)) { setMsg("f(x) ให้ค่าไม่ถูกต้อง"); return; }

    for (let k = 1; k <= N; k++) {
      if (Math.abs(fb - fa) < 1e-15) { setMsg("ตัวส่วน (f1 - f0) ใกล้ 0 เกินไป"); break; }

      // สูตร Secant:
      // x_{k+1} = x_k - f(x_k) (x_k - x_{k-1}) / ( f(x_k) - f(x_{k-1}) )
      const c = b - fb * (b - a) / (fb - fa);

      const err = k === 1 ? null : Math.abs((c - b) / (c || 1));
      table.push({ k, x0: a, x1: b, x2: c, f0: fa, f1: fb, err });

      a = b; fa = fb;
      b = c; fb = f(b);

      if (!isFinite(fb)) { setMsg("ได้ค่าไม่เป็นตัวเลข/ไม่สิ้นสุดระหว่างคำนวณ"); break; }
      if ((err !== null && err < eps) || Math.abs(fb) < eps) {
        setRows(table); setRoot(b); return;
      }
    }

    setRows(table);
    setRoot(isFinite(b) ? b : null);
  };

  const clearAll = () => { setRows([]); setRoot(null); setMsg(""); };

  // เซ็ตกราฟ y=f(x), y=0, จุดเริ่ม x0/x1 และราก 
  const chartData = useMemo(() => {
    // ช่วงกราฟยืดจาก min/max ของ x0,x1,root
    const xs = [Number(x0), Number(x1)];
    if (isFinite(root)) xs.push(root);
    const minX = Math.min(...xs.filter(isFinite));
    const maxX = Math.max(...xs.filter(isFinite));
    const span = Math.max(1, Math.abs(maxX - minX) || 1);
    const left = minX - 1.5 * span;
    const right = maxX + 1.5 * span;

    const N = 300;
    const step = (right - left) / (N - 1);
    const curve = [];
    for (let i = 0; i < N; i++) {
      const x = left + i * step;
      const y = f(x);
      if (isFinite(y)) curve.push({ x, y });
    }

    const ds = [
      {
        label: "f(x)",
        data: curve,
        borderColor: "#ffffff",
        backgroundColor: "rgba(255,255,255,.08)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.12,
        parsing: { xAxisKey: "x", yAxisKey: "y" },
      },
      {
        label: "y = 0",
        data: [{ x: left, y: 0 }, { x: right, y: 0 }],
        borderColor: "#666",
        borderDash: [6, 6],
        borderWidth: 1,
        pointRadius: 0,
      },
    ];

    // จุดเริ่ม x0, x1
    if (isFinite(Number(x0))) {
      ds.push({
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
    if (isFinite(Number(x1))) {
      ds.push({
        label: `x1 (${Number(x1).toFixed(4)})`,
        data: [{ x: Number(x1), y: 0 }],
        borderColor: "#14b8a6",
        backgroundColor: "#14b8a6",
        pointRadius: 6,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }
    // จุดราก
    if (root !== null && isFinite(root)) {
      ds.push({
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

    return { datasets: ds };
  }, [f, x0, x1, root]);

  const chartOptions = {
    responsive: true,
    interaction: { intersect: false, mode: "nearest" },
    plugins: {
      legend: { position: "top", labels: { filter: (it) => it.text !== "y = 0" } },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            if (ctx.dataset.label === "f(x)") {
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
        title: { display: true, text: "x", color: "#fff" },
        grid: { color: "rgba(255,255,255,.12)" },
        ticks: { color: "#fff" },
      },
      y: {
        title: { display: true, text: "f(x)", color: "#fff" },
        grid: { color: "rgba(255,255,255,.12)" },
        ticks: { color: "#fff" },
      },
    },
  };

  return (
    <div className="nm-container">
      <h1 className="nm-title">Secant Method</h1>

      {/* สูตร/แนวคิด */}
      <div className="nm-card" style={{ marginBottom: 12 }}>
        <div style={{ lineHeight: 1.65 }}>
          <b>สูตรหลัก:</b>{" "}
          <code>
            x<sub>k+1</sub> = x<sub>k</sub> − f(x<sub>k</sub>) · (x<sub>k</sub> − x<sub>k−1</sub>) / ( f(x<sub>k</sub>) − f(x<sub>k−1</sub>) )
          </code><br/>
          {/* <b>แนวคิด:</b> ใช้เส้นเซแค่นท์เชื่อมจุด (x<sub>k−1</sub>, f(x<sub>k−1</sub>)) และ (x<sub>k</sub>, f(x<sub>k</sub>)) เพื่อประมาณจุดตัดแกน x<br/> */}
          <b>เกณฑ์หยุด:</b>{" "}
          <code>|(xᵏ⁺¹ − xᵏ) / xᵏ⁺¹| &lt; tol</code> หรือ <code>|f(xᵏ⁺¹)| &lt; tol</code>
        </div>
      </div>

      {/* ฟอร์ม */}
      <form className="nm-card nm-form" onSubmit={solve}>
        <div className="nm-grid">
          <label className="nm-field">
            <span>f(x)</span>
            <input value={fx} onChange={(e) => setFx(e.target.value)} placeholder="เช่น x^3 - x - 2, sin(x)-x/2" />
          </label>
          <label className="nm-field">
            <span>x0 (เริ่มต้น 1)</span>
            <input type="number" step="any" value={x0} onChange={(e) => setX0(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>x1 (เริ่มต้น 2)</span>
            <input type="number" step="any" value={x1} onChange={(e) => setX1(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>tolerance</span>
            <input type="number" step="any" value={tol} onChange={(e) => setTol(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>max iterations</span>
            <input type="number" value={maxIter} onChange={(e) => setMaxIter(e.target.value)} />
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
          <p>f(root) = <b>{Number.isFinite(f(root)) ? f(root).toFixed(8) : "-"}</b></p>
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
                  <th>k</th><th>xₖ₋₁</th><th>xₖ</th><th>xₖ₊₁</th><th>f(xₖ₋₁)</th><th>f(xₖ)</th><th>Error (%)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k}>
                    <td>{r.k}</td>
                    <td>{r.x0}</td>
                    <td>{r.x1}</td>
                    <td>{r.x2}</td>
                    <td>{r.f0}</td>
                    <td>{r.f1}</td>
                    <td>{r.err === null ? "-" : (r.err * 100).toFixed(6)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* กราฟ */}
      {rows.length > 0 && (
        <div className="nm-card">
          <h2 className="nm-subtitle">กราฟ f(x) และตำแหน่งราก</h2>
          <div style={{ height: "420px", position: "relative" }}>
            <Line data={chartData} options={chartOptions} />
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: "#ccc" }}>
            <p>🔴 จุดแดง = รากโดยประมาณ</p>
            <p>🟢/🔵 จุดเขียว/ฟ้า = จุดเริ่ม x0, x1</p>
            <p>⚪ เส้นขาว = กราฟ f(x) | เส้นประเทา = y=0</p>
          </div>
        </div>
      )}
    </div>
  );
}
