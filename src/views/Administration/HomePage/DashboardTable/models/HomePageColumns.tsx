import React from "react";

import HomePageRow from "./HomePageRow";
import Column from "../../../../../components/DataTable/models/Column";
import { LinkText } from "../../../../../components/Common/hyperlinks";
import { PATH_ADMINISTRATION } from "../../../../../components/Paths/paths";

const homePageColumns: Column<HomePageRow>[] = [
  {
    field: "title",
    title: "Title",
    render: (data) => {
      return (
        <LinkText
          text={data.title}
          link={`${PATH_ADMINISTRATION}/home/edit/${data.id}`}
        />
      );
    },
  },
  { field: "description", title: "Description" },
  { field: "roles", title: "Roles" },
];

export default homePageColumns;
