// src/components/NewtonRaphson.jsx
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

export default function NewtonRaphson() {
  const [fx, setFx] = useState("x^3-x-2");   // f(x)
  const [fpx, setFpx] = useState("");            // f'(x) (ว่างได้ เดี๋ยว auto-derive)
  const [x0, setX0] = useState(1.5);
  const [tol, setTol] = useState(1e-6);
  const [maxIter, setMaxIter] = useState(50);

  const [rows, setRows] = useState([]);          // ตาราง iteration
  const [root, setRoot] = useState(null);
  const [msg, setMsg] = useState("");

  const f = useMemo(() => (x) => {
    try { return math.evaluate(fx, { x }); } catch { return NaN; }
  }, [fx]);

  // เลือกอนุพันธ์: ใช้ที่ผู้ใช้ใส่ หรือ derive อัตโนมัติด้วย mathjs
  const df = useMemo(() => {
    if (fpx && fpx.trim().length) {
      return (x) => { try { return math.evaluate(fpx, { x }); } catch { return NaN; } };
    }
    // derive auto
    try {
      const sym = math.derivative(fx, "x").toString();
      return (x) => { try { return math.evaluate(sym, { x }); } catch { return NaN; } };
    } catch {
      // ถ้า derive ไม่ได้ ใช้อนุพันธ์เชิงตัวเลขแทน
      return (x) => {
        const h = 1e-6;
        const f1 = f(x + h), f2 = f(x - h);
        return (f1 - f2) / (2 * h);
      };
    }
  }, [fx, fpx, f]);

  const solve = (e) => {
    e?.preventDefault();
    setRows([]); setRoot(null); setMsg("");

    let x = Number(x0);
    const eps = Number(tol);
    const N = Number(maxIter);
    if (!isFinite(x)) { setMsg("ค่า x0 ไม่ถูกต้อง"); return; }

    const table = [];
    for (let k = 1; k <= N; k++) {
      const fxv = f(x);
      const dfxv = df(x);
      if (!isFinite(fxv) || !isFinite(dfxv)) { setMsg("f(x) หรือ f'(x) ให้ค่าไม่ถูกต้อง"); break; }
      if (Math.abs(dfxv) < 1e-15) { setMsg("f'(x) ใกล้ 0 มาก ทำให้หารไม่ได้"); break; }

      const xnext = x - fxv / dfxv;                     // ★ สูตร NR: x_{k+1} = x_k - f(x_k)/f'(x_k)
      const err   = k === 1 ? null : Math.abs((xnext - x) / (xnext || 1));

      table.push({ k, x, fx: fxv, dfx: dfxv, xnext, err });
      x = xnext;

      if ((err !== null && err < eps) || Math.abs(f(x)) < eps) {
        setRows(table); setRoot(x); return;
      }
    }
    setRows(table);
    setRoot(isFinite(x) ? x : null);
  };

  const clearAll = () => { setRows([]); setRoot(null); setMsg(""); };

  // เซ็ตกราฟ y=f(x), y=0, จุดเริ่ม x0 และราก ----------
  const chartData = useMemo(() => {
    // ช่วงกราฟอิงจาก x0 และ root (ถ้ามี)
    const c = isFinite(root) ? root : Number(x0);
    const span = Math.max(1, Math.abs(Number(x0) - (isFinite(root) ? root : Number(x0))) || 1);
    const left = c - 2 * span, right = c + 2 * span;
    const N = 250, step = (right - left) / (N - 1);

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
  }, [f, x0, root]);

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
      <h1 className="nm-title">Newton–Raphson Method</h1>

      {/* สูตร/แนวคิด */}
      <div className="nm-card" style={{ marginBottom: 12 }}>
        <div style={{ lineHeight: 1.65 }}>
          <b>สูตรหลัก:</b>{" "}
          <code>x<sub>k+1</sub> = x<sub>k</sub> − f(x<sub>k</sub>)/f′(x<sub>k</sub>)</code><br/>
          <b>เกณฑ์หยุด:</b>{" "}
          <code>|(xᵏ⁺¹ − xᵏ) / xᵏ⁺¹| &lt; tol</code> หรือ <code>|f(xᵏ⁺¹)| &lt; tol</code><br/>
          <b>หมายเหตุ:</b> ถ้า <code>f′(x)</code> ใกล้ศูนย์เกินไปอาจไม่ลู่เข้า/กระโดดแรง — ควรเลือก <code>x0</code> ใกล้ราก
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
            <span>f′(x) </span>
            <input value={fpx} onChange={(e) => setFpx(e.target.value)} placeholder="ตัวอย่าง: 3x^2 - 1" />
          </label>
          <label className="nm-field">
            <span>x0 (ค่าเริ่มต้น)</span>
            <input type="number" step="any" value={x0} onChange={(e) => setX0(e.target.value)} />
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
                  <th>k</th><th>xₖ</th><th>f(xₖ)</th><th>f′(xₖ)</th><th>xₖ₊₁</th><th>Error (%)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k}>
                    <td>{r.k}</td>
                    <td>{r.x}</td>
                    <td>{r.fx}</td>
                    <td>{r.dfx}</td>
                    <td>{r.xnext}</td>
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
            <p>🟢 จุดเขียว = จุดเริ่ม x0</p>
            <p>⚪ เส้นขาว = กราฟ f(x) | เส้นประเทา = y=0</p>
          </div>
        </div>
      )}
    </div>
  );
}
