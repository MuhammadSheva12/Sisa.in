import Image from "next/image";
import { formatAmount } from "@/lib/currency";

// Data notifikasi: bisa berupa notifikasi aksi umum (kind: "action") atau notifikasi transaksi tercatat.
export type TransactionAlertData = {
  id: number;
} & (
  | { kind: "action"; label: string; message: string; details?: string }
  | { type: "INCOME" | "EXPENSE"; amount: number; category: string; note: string; warning?: string }
);

// Properti komponen notifikasi: data dan fungsi untuk menutupnya.
type TransactionAlertProps = {
  transaction: TransactionAlertData;
  onDismiss: () => void;
};

// Konfirmasi singkat yang tidak menghalangi form maupun bagian halaman lain.
export function TransactionAlert({ transaction, onDismiss }: TransactionAlertProps) {
  // Tentukan jenis notifikasi dan teks labelnya (peringatan budget lebih diutamakan daripada label transaksi biasa).
  const isAction = "kind" in transaction;
  const isIncome = !isAction && transaction.type === "INCOME";
  const alertLabel = isAction
    ? transaction.label
    : transaction.warning ? "PERINGATAN BUDGET" : isIncome ? "PEMASUKAN TERCATAT" : "PENGELUARAN TERCATAT";

  return (
    <aside className={`transaction-alert ${isAction ? "action-alert" : isIncome ? "income-alert" : "expense-alert"}`} role="status" aria-live="polite">
      <Image className="alert-coin" src="/illustrations/success-coin.svg" width={44} height={44} alt="" />
      <div className="alert-content">
        <div className="alert-label">{alertLabel}</div>
        {isAction ? <>
          <strong className="alert-amount alert-message">{transaction.message}</strong>
          {transaction.details && <div className="alert-details"><span>{transaction.details}</span></div>}
        </> : <>
          <strong className="alert-amount">{isIncome ? "+" : "−"}{formatAmount(transaction.amount)}</strong>
          <div className="alert-details"><span>{transaction.note || transaction.category}</span><i /> <span>{transaction.category}</span></div>
          {transaction.warning && <div className="alert-budget-warning">{transaction.warning}</div>}
        </>}
      </div>
      <button className="alert-dismiss" type="button" onClick={onDismiss} aria-label="Tutup notifikasi">×</button>
      <span className="alert-timer" aria-hidden="true" />
    </aside>
  );
}
