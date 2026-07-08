import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import InterviewRoom from "./pages/InterviewRoom";
import Results from "./pages/Results";
import Setup from "./pages/Setup";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/interview/:id" element={<InterviewRoom />} />
        <Route path="/results/:id" element={<Results />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
