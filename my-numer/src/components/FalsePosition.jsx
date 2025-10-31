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
import "../css/style.css";

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip
);

const math = create(all, {});

// คลาสแม่ Solver *****
class Solver {
  constructor(equation, xl, xr, tol, maxIter) {
    this.equation = equation;
    this.xl = xl;
    this.xr = xr;
    this.tol = tol;
    this.maxIter = maxIter;
    this.rows = [];
    this.root = null;
    this.msg = "";
  }

  // ฟังก์ชันคำนวณ f(x) (สามารถ override ได้ในคลาสลูก)
  f(x) {
    try {
      return math.evaluate(this.equation, { x });
    } catch {
      return NaN;
    }
  }

  // ฟังก์ชันคำนวณ root (ให้คลาสลูก implement)
  solve() {
    throw new Error("Method 'solve()' must be implemented in subclass");
  }

  // ฟังก์ชันแสดงผลลัพธ์
  getResult() {
    return { root: this.root, rows: this.rows, msg: this.msg };
  }
}

// ใช้สืบทอดจาก Solver
class FalsePositionSolver extends Solver {
  constructor(equation, xl, xr, tol, maxIter) {
    super(equation, xl, xr, tol, maxIter); // constructor ของคลาสแม่
  }

  solve() {
    let a = Number(this.xl);
    let b = Number(this.xr);
    const eps = Number(this.tol);
    const maxI = Number(this.maxIter);

    let fa = this.f(a);
    let fb = this.f(b);
    if (isNaN(fa) || isNaN(fb)) {
      this.msg = "สมการไม่ถูกต้อง";
      return;
    }

    // if (fa * fb > 0) {
    //   this.msg = "xl และ xr ต้องทำให้ f(x) มีคนละเครื่องหมาย";
    //   return;
    // }

    const list = [];
    let xm = a;
    let xmOld = null;

    // False Position Method
    for (let i = 1; i <= maxI; i++) {
      xmOld = xm;
      xm = (a * fb - b * fa) / (fb - fa);
      const fxm = this.f(xm);
      const err = i === 1 ? null : Math.abs((xm - xmOld) / xm);

      list.push({ XL: a, XR: b, XM: xm, FXM: fxm, ERR: err });

      if ((err !== null && err < eps) || Math.abs(fxm) < eps) {
        this.rows = list;
        this.root = xm;
        return;
      }

      if (fa * fxm < 0) {
        b = xm;
        fb = fxm;
      } else {
        a = xm;
        fa = fxm;
      }
    }

    this.rows = list;
    this.root = list.at(-1)?.XM ?? null;
  }
}

// Component สำหรับการแสดงผล
export default function FalsePosition() {
  const [equation, setEquation] = useState("");
  const [xl, setXl] = useState(1.5);
  const [xr, setXr] = useState(2);
  const [tol, setTol] = useState(1e-6);
  const [maxIter, setMaxIter] = useState(10);

  const [solver, setSolver] = useState(null);

  // ฟังก์ชันคำนวณ
  const handleSolve = (e) => {
    e.preventDefault();
    const newSolver = new FalsePositionSolver(equation, xl, xr, tol, maxIter);
    newSolver.solve();
    setSolver(newSolver);
  };

  const clearAll = () => {
    setSolver(null);
  };

  
  const handleRandomEquation = async () => {
    try {
      const res = await fetch("http://127.0.0.1:4000/api/bisection");

      if (!res.ok) throw new Error("ไม่สามารถดึงโจทย์ได้");

      const data = await res.json();
      if (data.equation) {
        setEquation(data.equation);
      }
    } catch (error) {
      console.error(error);
      alert("เกิดข้อผิดพลาดในการสุ่มโจทย์");
    }
  };

  // การเซ็ตข้อมูลกราฟ
  const getChartData = () => {
    if (!solver) return { datasets: [] };
    const initialXl = Number(xl);
    const initialXr = Number(xr);
    const range = initialXr - initialXl || 1;
    const padding = range * 0.5;
    const chartXl = initialXl - padding;
    const chartXr = initialXr + padding;
    const points = 200;
    const step = (chartXr - chartXl) / (points - 1);

    const xs = [];
    const ys = [];
    for (let i = 0; i < points; i++) {
      const x = chartXl + i * step;
      const y = solver.f(x);
      if (!isNaN(y) && isFinite(y)) {
        xs.push(x);
        ys.push(y);
      }
    }

    const datasets = [
      {
        label: "f(x)",
        data: xs.map((x, i) => ({ x, y: ys[i] })),
        borderColor: "#ffffff",
        backgroundColor: "rgba(255,255,255,.1)",
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
        tension: 0.1,
      },
    ];

    if (solver.root !== null) {
      datasets.push({
        label: `Root (${solver.root.toFixed(6)})`,
        data: [{ x: solver.root, y: 0 }],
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

  const chartData = getChartData();
  const chartOptions = {
    responsive: true,
    interaction: { intersect: false, mode: "nearest" },
    plugins: {
      legend: {
        position: "top",
        labels: {
          filter: (item) => item.text !== "y = 0",
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            if (ctx.dataset.label === "f(x)") {
              return `f(${ctx.parsed.x.toFixed(4)}) = ${ctx.parsed.y.toFixed(4)}`;
            }
            return `${ctx.dataset.label}: (${ctx.parsed.x.toFixed(6)}, ${ctx.parsed.y.toFixed(6)})`;
          },
        },
      },
    },
    scales: {
      x: {
        type: "linear",
        position: "bottom",
        title: { display: true, text: "x", color: "#fff" },
        grid: { color: "rgba(255,255,255,.1)" },
        ticks: { color: "#fff" },
      },
      y: {
        title: { display: true, text: "f(x)", color: "#fff" },
        grid: { color: "rgba(255,255,255,.1)" },
        ticks: { color: "#fff" },
      },
    },
  };

  return (
    <div className="nm-container">
      <h1 className="nm-title">False Position Method</h1>

      <form className="nm-card nm-form" onSubmit={handleSolve}>
        <div className="nm-grid">
          <label className="nm-field">
            <span>f(x)</span>
            <input
              value={equation}
              onChange={(e) => setEquation(e.target.value)}
              placeholder="เช่น x^2 - 4, sin(x), log(x)"
            />
          </label>
          <label className="nm-field">
            <span>xl (ขอบซ้าย)</span>
            <input type="number" step="any" value={xl} onChange={(e) => setXl(e.target.value)} />
          </label>
          <label className="nm-field">
            <span>xr (ขอบขวา)</span>
            <input type="number" step="any" value={xr} onChange={(e) => setXr(e.target.value)} />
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
          <button className="nm-btn" type="button" onClick={clearAll}>ล้างข้อมูล</button>
          <button className="nm-btn" type="button" onClick={handleRandomEquation}>สุ่มโจทย์</button>
        </div>
      </form>

      {solver && solver.root !== null && (
        <div className="nm-card">
          <h2 className="nm-subtitle">ผลลัพธ์</h2>
          <p>ค่าราก (Root) XM = <b>{solver.root.toFixed(8)}</b></p>
          <p>ค่า f(XM) = <b>{solver.f(solver.root).toFixed(8)}</b></p>
        </div>
      )}

      {solver && solver.rows.length > 0 && (
        <div className="nm-card nm-table-wrap">
          <h2 className="nm-subtitle">ตาราง Iteration</h2>
          <table className="nm-table">
            <thead>
              <tr>
                <th>รอบที่</th>
                <th>XL</th>
                <th>XR</th>
                <th>XM</th>
                <th>f(XM)</th>
                <th>Error (%)</th>
              </tr>
            </thead>
            <tbody>
              {solver.rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{r.XL.toFixed(8)}</td>
                  <td>{r.XR.toFixed(8)}</td>
                  <td>{r.XM.toFixed(8)}</td>
                  <td>{r.FXM.toFixed(8)}</td>
                  <td>{r.ERR === null ? "-" : (r.ERR * 100).toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {solver && solver.rows.length > 0 && (
        <div className="nm-card">
          <h2 className="nm-subtitle">กราฟ f(x) และตำแหน่งราก</h2>
          <div style={{ height: "400px", position: "relative" }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}
    </div>
  );
}
