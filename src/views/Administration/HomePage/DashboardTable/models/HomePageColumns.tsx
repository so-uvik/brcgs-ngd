import React from "react";
import { Link } from "react-router-dom";

import HomePageRow from "./HomePageRow";
import Column from "../../../../../components/DataTable/models/Column";
import { PATH_ADMINISTRATION } from "../../../../../components/Paths/paths";

const homePageColumns: Column<HomePageRow>[] = [
  {
    field: "title",
    title: "Title",
    // A router Link, not LinkText: LinkText doesn't navigate to the edit route.
    render: (data) => (
      <Link
        to={`${PATH_ADMINISTRATION}/home/edit/${data.id}`}
        state={{ title: data.title }}
        className="font-medium underline underline-offset-4"
      >
        {data.title}
      </Link>
    ),
  },
  { field: "description", title: "Description" },
  { field: "roles", title: "Roles" },
];

export default homePageColumns;
