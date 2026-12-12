import { TableCell, TableHead, TableRow, TableSortLabel } from "@mui/material";
import type { SortBy, SortDir } from "../types";

interface EntryTableHeadProps {
  sortBy: SortBy;
  sortDir: SortDir;
  onToggleSort: (col: SortBy) => void;
}

export default function EntryTableHead({ sortBy, sortDir, onToggleSort }: EntryTableHeadProps) {
  return (
    <TableHead>
      <TableRow>
        <TableCell>
          <TableSortLabel
            active={sortBy === "date"}
            direction={sortBy === "date" ? sortDir : "desc"}
            onClick={() => onToggleSort("date")}
          >
            Date
          </TableSortLabel>
        </TableCell>
        <TableCell>Type</TableCell>
        <TableCell>
          <TableSortLabel
            active={sortBy === "category"}
            direction={sortBy === "category" ? sortDir : "asc"}
            onClick={() => onToggleSort("category")}
          >
            Category
          </TableSortLabel>
        </TableCell>
        <TableCell>Account</TableCell>
        <TableCell align="right">
          <TableSortLabel
            active={sortBy === "amount"}
            direction={sortBy === "amount" ? sortDir : "desc"}
            onClick={() => onToggleSort("amount")}
          >
            Amount
          </TableSortLabel>
        </TableCell>
        <TableCell>Description</TableCell>
        <TableCell>Actions</TableCell>
      </TableRow>
    </TableHead>
  );
}
