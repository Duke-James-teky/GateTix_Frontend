import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import App from "./app/App";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./index.css";
import "./styles/site.css";
import "./styles/dashboard.css";
import "./styles/brand.css";
import "./styles/motion.css";
import "./styles/subscriptions.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
