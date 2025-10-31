import React, { Component } from 'react';
import { create, all } from 'mathjs';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip,
} from 'chart.js';
import '../css/style.css';

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip
);

const math = create(all, {});

/*
 *Encapsulation 
 */
class RootFindingMethod {
  constructor(equation, tolerance = 1e-6, maxIterations = 100) {
    this._equation = equation;
    this._tolerance = tolerance;
    this._maxIterations = maxIterations;
    this._iterations = [];
    this._root = null;
  }

  get equation() { return this._equation; }
  get tolerance() { return this._tolerance; }
  get maxIterations() { return this._maxIterations; }
  get iterations() { return this._iterations; }
  get root() { return this._root; }

  set equation(eq) { this._equation = eq; }
  set tolerance(tol) { this._tolerance = tol; }
  set maxIterations(max) { this._maxIterations = max; }

  evaluateFunction(x) {
    try {
      return math.evaluate(this._equation, { x });
    } catch {
      return NaN;
    }
  }

  solve() {
    throw new Error('Method solve() must be implemented in subclass');
  }

  addIteration(data) {
    this._iterations.push(data);
  }

  reset() {
    this._iterations = [];
    this._root = null;
  }
}

// Bisection Method inher

class BisectionMethod extends RootFindingMethod {
  constructor(equation, xl, xr, tolerance = 1e-6, maxIterations = 100) {
    super(equation, tolerance, maxIterations);
    this._xl = xl;
    this._xr = xr;
  }

  get xl() { return this._xl; }
  get xr() { return this._xr; }
  set xl(val) { this._xl = val; }
  set xr(val) { this._xr = val; }

  solve() {
    this.reset();

    let a = this._xl;
    let b = this._xr;
    const fa = this.evaluateFunction(a);
    const fb = this.evaluateFunction(b);

    if (isNaN(fa) || isNaN(fb)) {
      throw new Error('สมการไม่ถูกต้อง');
    }

    let xmOld = null;
    let faTemp = fa;

    for (let i = 1; i <= this._maxIterations; i++) {
      const xm = (a + b) / 2;
      const fxm = this.evaluateFunction(xm);
      const error = xmOld === null ? null : Math.abs((xm - xmOld) / xm);

      this.addIteration({
        iteration: i,
        xl: a,
        xr: b,
        xm: xm,
        fxm: fxm,
        error: error
      });

      if ((error !== null && error < this._tolerance) || Math.abs(fxm) < this._tolerance) {
        this._root = xm;
        return {
          success: true,
          root: xm,
          iterations: this._iterations
        };
      }

      if (faTemp * fxm < 0) {
        b = xm;
      } else {
        a = xm;
        faTemp = fxm;
      }

      xmOld = xm;
    }

    this._root = this._iterations[this._iterations.length - 1]?.xm || null;
    return {
      success: true,
      root: this._root,
      iterations: this._iterations
    };
  }

  getChartData(padding = 0.5) {
    if (this._iterations.length === 0) return null;

    const range = this._xr - this._xl;
    const chartXl = this._xl - range * padding;
    const chartXr = this._xr + range * padding;
    const points = 200;
    const step = (chartXr - chartXl) / (points - 1);

    const xValues = [];
    const yValues = [];

    for (let i = 0; i < points; i++) {
      const x = chartXl + i * step;
      const y = this.evaluateFunction(x);
      if (!isNaN(y) && isFinite(y)) {
        xValues.push(x);
        yValues.push(y);
      }
    }

    return {
      xValues,
      yValues,
      chartXl,
      chartXr
    };
  }
}


// React Component 
class Bisection extends Component {
  constructor(props) {
    super(props);
    
    this.state = {
      equation: '',
      xl: 1.5,
      xr: 2,
      tolerance: 1e-6,
      maxIterations: 10,
      result: null,
      errorMessage: ''
    };

    this.handleSolve = this.handleSolve.bind(this);
    this.handleClear = this.handleClear.bind(this);
    this.handleRandomEquation = this.handleRandomEquation.bind(this);
  }

  handleInputChange(field, value) {
    this.setState({ [field]: value });
  }

  handleSolve(e) {
    e?.preventDefault();

    try {
      const bisection = new BisectionMethod(
        this.state.equation,
        Number(this.state.xl),
        Number(this.state.xr),
        Number(this.state.tolerance),
        Number(this.state.maxIterations)
      );

      const result = bisection.solve();

      this.setState({
        result: {
          ...result,
          method: bisection,
          chartData: bisection.getChartData()
        },
        errorMessage: ''
      });

    } catch (error) {
      this.setState({
        result: null,
        errorMessage: error.message
      });
    }
  }

  handleClear() {
    this.setState({
      result: null,
      errorMessage: ''
    });
  }

  async handleRandomEquation() {
    try {
      const res = await fetch("http://127.0.0.1:4000/api/bisection");
      if (!res.ok) throw new Error("ไม่สามารถดึงโจทย์ได้");

      const data = await res.json();
      if (data.equation) {
        this.setState({ equation: data.equation });
      }
    } catch (error) {
      console.error(error);
      this.setState({ errorMessage: "⌛ เกิดข้อผิดพลาดในการสุ่มโจทย์" });
    }
  }

  buildChartData() {
    const { result } = this.state;
    if (!result || !result.chartData) return null;

    const { xValues, yValues, chartXl, chartXr } = result.chartData;
    const bisection = result.method;

    const datasets = [
      {
        label: "f(x)",
        data: xValues.map((x, i) => ({ x, y: yValues[i] })),
        borderColor: "#ffffff",
        backgroundColor: "rgba(255, 255, 255, 0.1)",
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
        tension: 0.1,
      },
      {
        label: "y = 0",
        data: [
          { x: chartXl, y: 0 },
          { x: chartXr, y: 0 },
        ],
        borderColor: "#666666",
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        borderDash: [5, 5],
      }
    ];

    if (result.root !== null) {
      datasets.push({
        label: `Root (${result.root.toFixed(6)})`,
        data: [{ x: result.root, y: 0 }],
        borderColor: "#ff0037ff",
        backgroundColor: "#ff0037ff",
        pointRadius: 8,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }

    if (result.iterations.length > 0) {
      const firstIter = result.iterations[0];
      datasets.push({
        label: "Initial Bounds",
        data: [
          { x: firstIter.xl, y: bisection.evaluateFunction(firstIter.xl) },
          { x: firstIter.xr, y: bisection.evaluateFunction(firstIter.xr) },
        ],
        borderColor: "#00ff00",
        backgroundColor: "#00ff00",
        pointRadius: 6,
        pointBorderWidth: 2,
        pointBorderColor: "#ffffff",
        showLine: false,
      });
    }

    return { datasets };
  }

  getChartOptions() {
    return {
      responsive: true,
      interaction: {
        intersect: false,
        mode: "nearest",
      },
      plugins: {
        legend: {
          position: "top",
          labels: {
            filter: function (legendItem, chartData) {
              return legendItem.datasetIndex !== 1;
            },
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              if (context.dataset.label === "f(x)") {
                return `f(${context.parsed.x.toFixed(4)}) = ${context.parsed.y.toFixed(4)}`;
              }
              return `${context.dataset.label}: (${context.parsed.x.toFixed(6)}, ${context.parsed.y.toFixed(6)})`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          position: "bottom",
          title: { display: true, text: "x", color: "#ffffff" },
          grid: { color: "rgba(255, 255, 255, 0.1)" },
          ticks: { color: "#ffffff" },
        },
        y: {
          title: { display: true, text: "f(x)", color: "#ffffff" },
          grid: { color: "rgba(255, 255, 255, 0.1)" },
          ticks: { color: "#ffffff" },
        },
      },
      elements: {
        point: {
          hoverRadius: 10,
        },
        line: {
          tension: 0.1,
        },
      },
    };
  }

  render() {
    const { equation, xl, xr, tolerance, maxIterations, result, errorMessage } = this.state;
    const chartData = this.buildChartData();
    const chartOptions = this.getChartOptions();

    return (
      <div className="nm-container">
        <h1 className="nm-title">Bisection Method</h1>

        <form className="nm-card nm-form" onSubmit={this.handleSolve}>
          <div className="nm-grid">
            <label className="nm-field">
              <span>f(x)</span>
              <input
                value={equation}
                onChange={(e) => this.handleInputChange('equation', e.target.value)}
                placeholder="เช่น x^2 - 4, sin(x), log(x)"
              />
            </label>
            <label className="nm-field">
              <span>xl (ขอบเขตซ้าย)</span>
              <input
                type="number"
                step="any"
                value={xl}
                onChange={(e) => this.handleInputChange('xl', e.target.value)}
              />
            </label>
            <label className="nm-field">
              <span>xr (ขอบเขตขวา)</span>
              <input
                type="number"
                step="any"
                value={xr}
                onChange={(e) => this.handleInputChange('xr', e.target.value)}
              />
            </label>
            <label className="nm-field">
              <span>tolerance</span>
              <input
                type="number"
                step="any"
                value={tolerance}
                onChange={(e) => this.handleInputChange('tolerance', e.target.value)}
              />
            </label>
            <label className="nm-field">
              <span>max iterations</span>
              <input
                type="number"
                value={maxIterations}
                onChange={(e) => this.handleInputChange('maxIterations', e.target.value)}
              />
            </label>
          </div>

          <div className="nm-actions">
            <button className="nm-btn primary" type="submit">
              คำนวณ
            </button>
            <button className="nm-btn" type="button" onClick={this.handleClear}>
              ล้างข้อมูล
            </button>
            <button className="nm-btn" type="button" onClick={this.handleRandomEquation}>
              สุ่มโจทย์
            </button>
          </div>

          {errorMessage && <p className="nm-alert">{errorMessage}</p>}
        </form>

        {result && result.success && result.root !== null && !errorMessage && (
          <div className="nm-card">
            <h2 className="nm-subtitle">ผลลัพธ์</h2>
            <p>
              ค่าราก (Root) XM = <b>{result.root.toFixed(8)}</b>
            </p>
            <p>
              ค่า f(XM) = <b>{result.method.evaluateFunction(result.root).toFixed(8)}</b>
            </p>
            <p>
              จำนวนรอบการคำนวณ: <b>{result.iterations.length}</b> รอบ
            </p>
          </div>
        )}

        {result && result.iterations.length > 0 && (
          <div className="nm-card nm-table-wrap">
            <h2 className="nm-subtitle">ตาราง Iteration</h2>
            <div style={{ overflowX: "auto" }}>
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
                  {result.iterations.map((iter, idx) => (
                    <tr key={idx}>
                      <td>{iter.iteration}</td>
                      <td>{iter.xl.toFixed(8)}</td>
                      <td>{iter.xr.toFixed(8)}</td>
                      <td>{iter.xm.toFixed(8)}</td>
                      <td>{iter.fxm.toFixed(8)}</td>
                      <td>{iter.error === null ? '-' : (iter.error * 100).toFixed(6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {chartData && (
          <div className="nm-card">
            <h2 className="nm-subtitle">กราฟ f(x) และตำแหน่งราก</h2>
            <div style={{ height: "400px", position: "relative" }}>
              <Line data={chartData} options={chartOptions} />
            </div>
            <div style={{ marginTop: "10px", fontSize: "12px", color: "#ccc" }}>
              <p>🔴 จุดสีแดง = ตำแหน่งราก (Root)</p>
              <p>🟢 จุดสีเขียว = ขอบเขตเริ่มต้น (xl, xr)</p>
              <p>⚪ เส้นขาว = กราฟ f(x)</p>
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default Bisection;