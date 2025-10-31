import React, { useState, useMemo } from "react";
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

// มองหาระยะที่ f(xi) กับ f(xi+1) คนละเครื่องหมาย แล้วประมาณรากด้วยเส้นตรง (linear interpolation)
export default function Graphical() {
  const [equation, setEquation] = useState("x^3-x-2");
  const [xmin, setXmin] = useState(-2);
  const [xmax, setXmax] = useState(3);
  const [points, setPoints] = useState(400);   // จำนวนจุดบนกราฟ
  const [decimals, setDecimals] = useState(6); // ความละเอียดแสดงผล

  const [samples, setSamples] = useState([]);  // [{x,y}]
  const [roots, setRoots] = useState([]);      // [{x, y:0}]
  const [msg, setMsg] = useState("");

  const f = (x) => {
    try { return math.evaluate(equation, { x }); } catch { return NaN; }
  };

  // สูตรประมาณรากเชิงเส้นในช่วง [x1,x2]
  // xr = x1 - f1 * (x2 - x1) / (f2 - f1)
  const linearRoot = (x1, f1, x2, f2) => x1 - f1 * (x2 - x1) / (f2 - f1);

  const solve = (e) => {
    e?.preventDefault();
    setMsg(""); setRoots([]); setSamples([]);

    const a = Number(xmin), b = Number(xmax), n = Math.max(3, Number(points));
    if (!isFinite(a) || !isFinite(b) || a >= b) {
      setMsg("ช่วง [xmin, xmax] ไม่ถูกต้อง");
      return;
    }

    const step = (b - a) / (n - 1);
    const xs = Array.from({ length: n }, (_, i) => a + i * step);
    const data = xs.map((x) => ({ x, y: f(x) })).filter(p => isFinite(p.y));

    // หา sign-change intervals แล้วประมาณราก
    const found = [];
    for (let i = 0; i < data.length - 1; i++) {
      const p1 = data[i], p2 = data[i + 1];
      if (p1.y === 0) found.push({ x: p1.x, y: 0 });
      if (p1.y * p2.y < 0) {
        const xr = linearRoot(p1.x, p1.y, p2.x, p2.y);
        if (isFinite(xr)) found.push({ x: xr, y: 0 });
      }
    }

    setSamples(data);
    setRoots(mergeNearby(found, (b - a) * 0.01)); // รวมรากที่อยู่ใกล้กันมาก ๆ
    if (found.length === 0) setMsg("ไม่พบการตัดแกน x ในช่วงที่กำหนด (ลองขยายช่วงหรือเพิ่มจุด)");
  };

  // รวมรากที่ซ้ำซ้อน/ใกล้กันเกินไป
  const mergeNearby = (pts, eps) => {
    if (!pts.length) return [];
    const sorted = pts.slice().sort((p, q) => p.x - q.x);
    const merged = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      if (Math.abs(sorted[i].x - merged.at(-1).x) <= eps) {
        // เฉลี่ยตำแหน่ง
        merged[merged.length - 1].x = (merged.at(-1).x + sorted[i].x) / 2;
      } else {
        merged.push(sorted[i]);
      }
    }
    return merged;
  };

  const chartData = useMemo(() => {
    const datasets = [
      {
        label: "f(x)",
        data: samples,
        borderColor: "#ffffff",
        backgroundColor: "rgba(255,255,255,.08)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.12,
        fill: false,
        parsing: { xAxisKey: "x", yAxisKey: "y" },
      },
      {
        label: "y = 0",
        data: samples.length
          ? [{ x: samples[0].x, y: 0 }, { x: samples.at(-1).x, y: 0 }]
          : [{ x: Number(xmin), y: 0 }, { x: Number(xmax), y: 0 }],
        borderColor: "#666",
        borderWidth: 1,
        pointRadius: 0,
        borderDash: [6, 6],
        fill: false,
      },
    ];
    if (roots.length) {
      datasets.push({
        label: "Roots (approx.)",
        data: roots.map(r => ({ x: r.x, y: 0 })),
        borderColor: "#ff0037ff",
        backgroundColor: "#ff0037ff",
        pointRadius: 7,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }
    return { datasets };
  }, [samples, roots, xmin, xmax]);

  const chartOptions = {
    responsive: true,
    interaction: { intersect: false, mode: "nearest" },
    plugins: {
      legend: { position: "top", labels: { filter: it => it.text !== "y = 0" } },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            if (ctx.dataset.label === "f(x)")
              return `f(${ctx.parsed.x.toFixed(4)}) = ${ctx.parsed.y.toFixed(4)}`;
            if (ctx.dataset.label.startsWith("Roots"))
              return `root ≈ ${ctx.parsed.x.toFixed(6)}`;
            return null;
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
      <h1 className="nm-title">Graphical Method</h1>

      {/* กล่องสูตร/แนวคิด */}
      <div className="nm-card" style={{ marginBottom: 12 }}>
        <div style={{ lineHeight: 1.65 }}>
          <b>แนวคิด:</b> พล็อตกราฟ <code>y = f(x)</code> บนช่วงที่สนใจ แล้วหาระยะที่กราฟตัดแกน x<br/>
          <b>สูตรประมาณรากแบบเส้นตรง (ระหว่างจุดสองจุดที่ต่างเครื่องหมาย):</b>{" "}
          <code>x<sub>r</sub> = x<sub>1</sub> - f(x<sub>1</sub>) · (x<sub>2</sub> - x<sub>1</sub>) / (f(x<sub>2</sub>) - f(x<sub>1</sub>))</code><br/>
        </div>
      </div>

      {/* ฟอร์มตั้งค่า */}
      <form className="nm-card nm-form" onSubmit={solve}>
        <div className="nm-grid">
          <label className="nm-field">
            <span>f(x)</span>
            <input
              value={equation}
              onChange={(e) => setEquation(e.target.value)}
              placeholder="ตัวอย่าง: x^3 - x - 2, sin(x), log(x) ฯลฯ"
            />
          </label>
          <label className="nm-field">
            <span>xmin</span>
            <input type="number" step="any" value={xmin} onChange={(e)=>setXmin(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>xmax</span>
            <input type="number" step="any" value={xmax} onChange={(e)=>setXmax(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>points (ความละเอียดกราฟ)</span>
            <input type="number" value={points} onChange={(e)=>setPoints(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>decimals (แสดงผล)</span>
            <input type="number" value={decimals} onChange={(e)=>setDecimals(e.target.value)} />
          </label>
        </div>
        <div className="nm-actions">
          <button className="nm-btn primary" type="submit">พล็อตกราฟ</button>
          <button className="nm-btn" type="button" onClick={() => { setSamples([]); setRoots([]); setMsg(""); }}>
            ล้าง
          </button>
        </div>
        {msg && <div className="nm-alert">{msg}</div>}
      </form>

      {/* สรุปรากที่พบ */}
      {roots.length > 0 && (
        <div className="nm-card">
          <h2 className="nm-subtitle">รากโดยประมาณ</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {roots.map((r, i) => (
              <li key={i}>root[{i+1}] ≈ <b>{r.x.toFixed(decimals)}</b></li>
            ))}
          </ul>
        </div>
      )}

      {/* ตารางค่าตัวอย่าง (ย่อ) */}
      {samples.length > 0 && (
        <div className="nm-card nm-table-wrap">
          <h2 className="nm-subtitle">ตัวอย่างค่าบนช่วง (บางส่วน)</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="nm-table">
              <thead>
                <tr>
                  <th>#</th><th>x</th><th>f(x)</th>
                </tr>
              </thead>
              <tbody>
                {samples.filter((_, i) => i % Math.ceil(samples.length / 20) === 0).map((p, i) => (
                  <tr key={i}><td>{i+1}</td><td>{p.x.toFixed(6)}</td><td>{p.y.toFixed(6)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 8 }}>
            * แสดงทุกๆ ~{Math.ceil(samples.length / 20)} จุด เพื่อไม่ให้ตารางยาวเกินไป
          </div>
        </div>
      )}

      {/* กราฟ */}
      {samples.length > 0 && (
        <div className="nm-card">
          <h2 className="nm-subtitle">กราฟ f(x) และตำแหน่งราก</h2>
          <div style={{ height: "420px", position: "relative" }}>
            <Line data={chartData} options={chartOptions} />
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: "#ccc" }}>
            <p>🔴 จุดแดง = รากโดยประมาณจากการตัดแกน x</p>
            <p>⚪ เส้นขาว = กราฟ f(x) | เส้นประเทา = y=0</p>
          </div>
        </div>
      )}
    </div>
  );
}
