import { NavLink, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toast";
import HomeManagement from "./views/HomeManagement/Index";
import Administration from "./views/Administration";
import { PATH_ADMINISTRATION } from "./components/Paths/paths";

// shortcut: stand-in for the repo's app shell and sidebar (which already hides Home for roles without a page).
const navClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-sm ${isActive ? "bg-muted font-medium" : "hover:bg-muted/60"}`;

export default function App() {
  return (
    <div className="flex min-h-screen">
      <nav aria-label="Main" className="w-52 shrink-0 border-r p-3">
        <NavLink to="/" end className={navClass}>
          Home
        </NavLink>
        <NavLink to={PATH_ADMINISTRATION} className={navClass}>
          Administration
        </NavLink>
      </nav>
      <main className="min-w-0 flex-1 p-6">
        <Routes>
          <Route path="/" element={<HomeManagement />} />
          <Route path={`${PATH_ADMINISTRATION}/*`} element={<Administration />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}
