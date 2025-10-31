import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomeUI from "./components/HomeUI";
import Bisection from "./components/Bisection";
import FalsePosition from "./components/FalsePosition.jsx";
import OnePoint from "./components/OnePoint.jsx";
import Graphical from "./components/Graphical.jsx";
import NewtonRaphson from "./components/NewtonRaphson.jsx";
import Secant from "./components/Secant.jsx";

function App() {
  return (
    <Router>
      <Routes>
        {/* หน้า Home */}
        <Route path="/" element={<HomeUI />} />

        {/* Method ต่างๆ */}
        <Route path="/bisection" element={<Bisection />} />
        <Route path="/false-position" element={<FalsePosition />} />
        <Route path="/one-point" element={<OnePoint />} />
        <Route path="/graphical" element={<Graphical />} />
        <Route path="/newton-raphson" element={<NewtonRaphson />} />
        <Route path="/secant" element={<Secant />} />
        
      </Routes>
    </Router>
  );
}

export default App;
