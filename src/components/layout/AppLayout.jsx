import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function AppLayout() {
  const location = useLocation();

  return (
    <div className="app-shell">
      <Navbar />
      <main key={location.pathname} className="main-content page-enter">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
