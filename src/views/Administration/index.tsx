import React, { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import ContentPage from "../../components/ContentPage";
import AdministrationDashboard from "./Dashboard";
import { PATH_ADMINISTRATION } from "../../components/Paths/paths";
import axiosApi from "../../components/Api/Axios";
import BackendServices from "../../components/Api/BackendService";
import AdminHomePage from "./HomePage";
import LoadingOverlay from "../PublicDirectory/components/LoadingOverlay";

export interface AdminPageProps {
  readonly index: number;
  readonly pages: any;
}

export const AdminPages = []

const Administration = () => {
  const [pages, setPages] = useState<any>([]);

  useEffect(() => {
    const loadVisibility = async () => {
      try {
        const response = await axiosApi.get(
          `${BackendServices.DASHBOARD_SERVICE.DASHBOARD}/getAdministrationHomePageVisibility`
        );

        const isVisible = response.data === true;

        const pagesToShow = [
          { name: "Analytics", component: AdministrationDashboard, path: "" }
        ];
        
        if (isVisible) {
          pagesToShow.unshift({
            name: "Home Page",
            component: AdminHomePage,
            path: "home"
          });
        }

        setPages(pagesToShow);
      } catch (err) {
        console.error("Error loading homepage visibility", err);
        setPages([
          { name: "Analytics", component: AdministrationDashboard, path: "" }
        ]);
      }
    };

    loadVisibility();
  }, []);

  if (pages.length === 0) return <LoadingOverlay isLoading/>;

  return (
    <ContentPage title="Administration">
      <Routes>
        {pages.map((route: any, index: any) => (
          <Route
            key={route.path}
            path={`${route.path}/*`}
            element={<route.component index={index} pages={pages}/>}
          />
        ))}
      </Routes>
    </ContentPage>
  );
};

export default Administration;
