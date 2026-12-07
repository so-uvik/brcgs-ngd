import React from "react";
import { AdminPageProps } from "..";
import AdminPage from "../AdminPage";
import { Route, Routes } from "react-router-dom";
import AdminHomePageTable from "./DashboardTable";
import EditHomePageSheet from "./EditHomePageSheet";

const AdminHomePage = ({ index, pages }: AdminPageProps) => (
  <AdminPage index={index} pages={pages}>
    <Routes>
      <Route path={`/`} element={<AdminHomePageTable />}>
        <Route path="edit/:id" element={<EditHomePageSheet />} />
      </Route>
    </Routes>
  </AdminPage>
);

export default AdminHomePage;
