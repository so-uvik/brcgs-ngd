import type { ReactNode } from "react";

export default interface Column<T> {
  field: keyof T & string;
  title: string;
  render?: (data: T) => ReactNode;
}
