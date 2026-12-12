import {
  Box,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Building2 } from "lucide-react";
import type { UnitWithTenant } from "@/types";
import { mobileCardTableSx } from "@/lib/mobileTableSx";
import TenantTableRow from "./TenantTableRow";
import type { TenantRowActionHandlers } from "./TenantRowActions";

interface TenantTableProps extends TenantRowActionHandlers {
  tenants: UnitWithTenant[];
  showUnit: boolean;
}

export default function TenantTable({ tenants, showUnit, ...actions }: TenantTableProps) {
  if (tenants.length === 0) {
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Building2 size={40} style={{ opacity: 0.3 }} />
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          No records found
        </Typography>
      </Box>
    );
  }

  return (
    <TableContainer component={Card}>
      <Table size="small" sx={mobileCardTableSx}>
        <TableHead>
          <TableRow>
            <TableCell>Code</TableCell>
            <TableCell>Name</TableCell>
            {showUnit && <TableCell>Unit</TableCell>}
            <TableCell>Rent</TableCell>
            <TableCell>Services</TableCell>
            <TableCell>Move-in</TableCell>
            <TableCell>Advance Held</TableCell>
            <TableCell>Lease End</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tenants.map((row) => (
            <TenantTableRow key={row.tenant!.id} row={row} showUnit={showUnit} actions={actions} />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
