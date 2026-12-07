import React from "react";
import { Routes, Route } from "react-router-dom";
import DashboardTable from "./DashboardTable";
import AdminPage from "../AdminPage";
import { AdminPageProps } from "../index";
import { PATH_ADMINISTRATION } from "../../../components/Paths/paths";
import DashboardNew, { PATH_ADMIN_DASHBOARD_NEW } from "./DashboardNew";
import DashboardEdit from "./DashboardEdit";

export const PATH_ADMIN_DASHBOARDS = PATH_ADMINISTRATION;

const AdministrationDashboard = ({ index, pages }: AdminPageProps) => (
  <AdminPage index={index} pages={pages}>
    <Routes>
      <Route index element={<DashboardTable/>} />
      <Route
        path={`edit/:id`}
        element={<DashboardEdit/>}
      />
      <Route path={`new`} element={<DashboardNew dashboard={null}/>} />
    </Routes>
  </AdminPage>
);

export default AdministrationDashboard;
