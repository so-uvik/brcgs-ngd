import React from "react";
import { Outlet } from "react-router-dom";
import DataTable from "../../../../components/DataTable";
import HomePageRow from "./models/HomePageRow";
import homePageColumns from "./models/HomePageColumns";
import getAdminHomePageDetailed from "../http/getAdminHomePageDetailed";
import { getRoleLabel } from "../../../../Authentication/Auth";

const AdminHomePageTable = () => (
  <div>
    <DataTable<HomePageRow>
      fetchData={() =>
        getAdminHomePageDetailed().then((homePages) =>
          homePages.map((page) => ({
            id: page.homePageId,
            title: page.title,
            description: page.description,
            roles: page.roles.map((role)=> getRoleLabel(role)).join(", "),
          }))
        )
      }
      columns={homePageColumns}
      toolBarOptions={{
        searchField: { enable: false }, 
      }}
    ></DataTable>
    {/* The edit sheet, when its route is open. */}
    <Outlet />
  </div>
);

export default AdminHomePageTable;
