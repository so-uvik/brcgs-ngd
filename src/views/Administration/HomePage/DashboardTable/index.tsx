import React, { useCallback, useState } from "react";
import { Outlet } from "react-router-dom";
import DataTable from "../../../../components/DataTable";
import Toast from "../../../../components/Toast";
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
            id: page.homepageId,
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
    <EditSheetOutlet />
  </div>
);

/**
 * The edit sheet, when its route is open, and its "saved" toast, which must outlive the sheet.
 * Its own component so a toast doesn't re-render (and refetch) the table.
 */
const EditSheetOutlet = () => {
  const [saved, setSaved] = useState<string | null>(null);
  // Stable, as Toast re-shows its message whenever `close` changes.
  const closeSaved = useCallback(() => setSaved(null), []);
  return (
    <>
      <Outlet context={setSaved} />
      <Toast open={saved !== null} message={saved ?? ""} close={closeSaved} />
    </>
  );
};

export default AdminHomePageTable;
