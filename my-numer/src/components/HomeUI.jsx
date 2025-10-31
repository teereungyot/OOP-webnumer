import React from "react";
import { Link } from "react-router-dom";

export default function HomeUI() {
  return (
    <div className="home-container">
      <h1 className="home-title">Numerical Methods</h1>

      {/* Section 1: Root of Equation */}
      <p className="home-subtitle">Root of Equations</p>
      <div className="home-menu">
        <Link to="/bisection" className="home-card"><p>Bisection Method</p></Link>
        <Link to="/false-position" className="home-card"><p>False Position Method</p></Link>
        <Link to="/one-point" className="home-card"><p>One-Point Iteration</p></Link>
        <Link to="/graphical" className="home-card"><p>Graphical Method</p></Link>
        <Link to="/newton-raphson" className="home-card"><p>Newton-Raphson Method</p></Link>
        <Link to="/secant" className="home-card"><p>Secant Method</p></Link>
      </div>
      </div>
  );
}
