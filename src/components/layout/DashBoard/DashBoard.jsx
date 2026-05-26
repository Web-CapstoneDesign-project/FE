import { Outlet } from "react-router-dom";

export default function DashBoard() {
  return (
    <div className="app-shell">
      <Outlet />
    </div>
  );
}
