"use client";

import { useState } from "react";
import { Alert, Box, Button, Snackbar } from "@mui/material";
import { ArrowLeftRight, Plus } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";
import { useAccountsData } from "./hooks/useAccountsData";
import { useAccountForm } from "./hooks/useAccountForm";
import { useAccountDelete } from "./hooks/useAccountDelete";
import { useAccountPin } from "./hooks/useAccountPin";
import { useAccountTypeOptions } from "./hooks/useAccountTypeOptions";
import { useTransferDrawer } from "../hooks/useTransferDrawer";
import AccountsSummary from "./components/AccountsSummary";
import AccountsTable from "./components/AccountsTable";
import AccountFormDrawer from "./components/AccountFormDrawer";
import TransferDrawer from "../components/TransferDrawer";

export default function AccountsPage() {
  const [toast, setToast] = useState<string | null>(null);
  const confirm = useConfirmDialog();

  const data = useAccountsData();
  const [editingTypeId, setEditingTypeId] = useState("");
  const accountTypes = useAccountTypeOptions(editingTypeId);
  const form = useAccountForm(accountTypes.types, data.load);
  const { deleteAccount } = useAccountDelete(confirm.openConfirm, data.load, setToast);
  const pin = useAccountPin(data.load, setToast);
  // Same drawer as the Ledger — moving money is easiest where the balances are.
  const transfer = useTransferDrawer(data.load, data.accounts);

  return (
    <Box>
      <PageHeader
        title="Accounts"
        subtitle="Cash, bank, mobile wallets and credit cards"
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<ArrowLeftRight size={16} />}
              onClick={() => transfer.openTransfer()}
            >
              Transfer
            </Button>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={form.openAdd}>
              Add Account
            </Button>
          </>
        }
      />

      <AccountsSummary
        cashRows={data.cashRows}
        cardDebtRows={data.cardDebtRows}
        activeCount={data.activeCount}
      />

      <AccountsTable
        accounts={data.accounts}
        loading={data.loading}
        expandedId={data.expandedId}
        txLoading={data.txLoading}
        txByAccount={data.txByAccount}
        onToggleExpand={data.toggleExpand}
        onEdit={(a) => {
          setEditingTypeId(a.accountTypeId);
          form.openEdit(a);
        }}
        onDelete={deleteAccount}
        onTransfer={(a) => transfer.openTransfer(a.id)}
        onTogglePin={pin.togglePin}
        pinningId={pin.pinningId}
      />

      <TransferDrawer
        open={transfer.transferOpen}
        transfer={transfer.transfer}
        setTransfer={transfer.setTransfer}
        accounts={data.accounts}
        transferSaving={transfer.transferSaving}
        transferError={transfer.transferError}
        onClose={transfer.closeTransfer}
        onSave={transfer.saveTransfer}
      />

      <AccountFormDrawer
        open={form.drawerOpen}
        editing={!!form.editing}
        editingHasEntries={form.editingHasEntries}
        form={form.form}
        kind={form.kind}
        typeOptions={accountTypes.options}
        saving={form.saving}
        error={form.error}
        onChange={form.setForm}
        onClose={form.closeDrawer}
        onSave={form.save}
      />

      <ConfirmDialog
        open={!!confirm.dialog}
        title={confirm.dialog?.title ?? ""}
        message={confirm.dialog?.message ?? ""}
        confirmLabel={confirm.dialog?.confirmLabel}
        confirmColor={confirm.dialog?.confirmColor}
        loading={confirm.loading}
        error={confirm.error}
        onConfirm={confirm.runConfirm}
        onClose={confirm.closeConfirm}
      />

      <Snackbar
        open={!!toast}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="error" onClose={() => setToast(null)} variant="filled">
          {toast}
        </Alert>
      </Snackbar>
    </Box>
  );
}
