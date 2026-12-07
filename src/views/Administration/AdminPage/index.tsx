import React, { PropsWithChildren } from "react";
import { useNavigate } from "react-router-dom";
import TabsBar from "../../../components/Common/Tab";
import { AdminPageProps, AdminPages } from "../index";
import { PATH_ADMINISTRATION } from "../../../components/Paths/paths";

const AdminPage = ({
  children,
  index,
  pages,
}: PropsWithChildren<AdminPageProps>) => {
  const history = useNavigate();
  return (
    <div>
      <TabsBar
        value={index}
        onChange={(value) => {
          history(`${PATH_ADMINISTRATION}/${pages[value].path}`);
        }}
        labels={pages.map((page: any) => page.name)}
        centered={false}
      />
      {children}
    </div>
  );
};

export default AdminPage;
