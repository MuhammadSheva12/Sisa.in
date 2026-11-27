"use client";

import { useState, type FormEvent } from "react";
import { ApiError, type ApiSavingsGoal } from "@/lib/api";
import { formatAmount, integerFormat } from "@/lib/currency";
import { unlockTransactionSound } from "@/lib/feedback";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

// Properti bagian tabungan: daftar target dan aksi simpan/hapus target serta setoran.
type Props = {
  goals: ApiSavingsGoal[];
  onSaveGoal: (input: { id?: string; name: string; targetAmount: number }) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAddContribution: (goalId: string, input: { amount: number; date: string; note: string }) => Promise<void>;
  onDeleteContribution: (goalId: string, contributionId: string) => Promise<void>;
};

// Tanggal hari ini (YYYY-MM-DD) untuk nilai awal tanggal setoran.
function today() {
  return new Date().toLocaleDateString("sv-SE");
}

// Kelola target dan setoran tabungan manual, terpisah dari transaksi pemasukan dan pengeluaran.
export function SavingsSection({ goals, onSaveGoal, onDeleteGoal, onAddContribution, onDeleteContribution }: Props) {
  // State dialog target/setoran, isian form, dan aksi hapus yang menunggu konfirmasi.
  const [goalDialog, setGoalDialog] = useState<ApiSavingsGoal | "new" | null>(null);
  const [contributionGoal, setContributionGoal] = useState<ApiSavingsGoal | null>(null);
  const [name, setName] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState<
    | { kind: "goal"; goal: ApiSavingsGoal }
    | { kind: "contribution"; goal: ApiSavingsGoal; contributionId: string; amount: number }
    | null
  >(null);

  // Buka form target: kosong untuk target baru, atau terisi untuk mengubah target.
  function openGoal(goal?: ApiSavingsGoal) {
    setGoalDialog(goal ?? "new");
    setName(goal?.name ?? "");
    setTargetInput(goal ? integerFormat.format(goal.targetAmount) : "");
    setError("");
  }

  // Buka form setoran untuk target tertentu dengan isian awal kosong dan tanggal hari ini.
  function openContribution(goal: ApiSavingsGoal) {
    setContributionGoal(goal);
    setAmountInput("");
    setDate(today());
    setNote("");
    setError("");
  }

  // Validasi target lalu simpan (buat atau ubah); error API ditampilkan di form.
  async function submitGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetAmount = Number(targetInput.replace(/\D/g, ""));
    if (!Number.isSafeInteger(targetAmount) || targetAmount <= 0) {
      setError("Masukkan target tabungan lebih dari Rp0.");
      return;
    }
    unlockTransactionSound();
    try {
      await onSaveGoal({ id: goalDialog && typeof goalDialog === "object" ? goalDialog.id : undefined, name: name.trim(), targetAmount });
      setGoalDialog(null);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Target belum tersimpan. Coba lagi.");
    }
  }

  // Validasi nominal setoran lalu simpan; error API ditampilkan di form.
  async function submitContribution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contributionGoal) return;
    const amount = Number(amountInput.replace(/\D/g, ""));
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Masukkan jumlah setoran lebih dari Rp0.");
      return;
    }
    unlockTransactionSound();
    try {
      await onAddContribution(contributionGoal.id, { amount, date, note: note.trim() });
      setContributionGoal(null);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Setoran belum tersimpan. Coba lagi.");
    }
  }

  // Minta konfirmasi sebelum menghapus target.
  function removeGoal(goal: ApiSavingsGoal) {
    setConfirmAction({ kind: "goal", goal });
  }

  // Minta konfirmasi sebelum menghapus setoran.
  function removeContribution(goal: ApiSavingsGoal, contributionId: string, amount: number) {
    setConfirmAction({ kind: "contribution", goal, contributionId, amount });
  }

  // Panel tabungan: konfirmasi hapus, kartu tiap target, serta dialog form target dan setoran.
  return (
    <section className="panel savings-section" id="tabungan">
      <div className="panel-heading">
        <div><p className="eyebrow">Target dan setoran fleksibel</p><h2>Tabungan</h2><p className="savings-intro">Catat setoran kapan saja. Tabungan dicatat terpisah dari pemasukan dan pengeluaran.</p></div>
        <button className="secondary-button" type="button" onClick={() => openGoal()}>+ Target baru</button>
      </div>
      {!goalDialog && !contributionGoal && error && <p className="auth-error" role="alert">{error}</p>}
      {/* Konfirmasi hapus target atau setoran */}
      {confirmAction && <ConfirmDialog
        title={confirmAction.kind === "goal" ? `Hapus target ${confirmAction.goal.name}?` : "Hapus setoran ini?"}
        description={confirmAction.kind === "goal" ? "Target dan seluruh riwayat setorannya akan dihapus. Tindakan ini tidak dapat dibatalkan." : `Setoran ${formatAmount(confirmAction.amount)} akan dihapus dari riwayat. Tindakan ini tidak dapat dibatalkan.`}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          unlockTransactionSound();
          if (confirmAction.kind === "goal") await onDeleteGoal(confirmAction.goal.id);
          else await onDeleteContribution(confirmAction.goal.id, confirmAction.contributionId);
        }}
      />}
      {/* Kartu target dengan progres dan riwayat setoran, atau pesan kosong */}
      {goals.length ? <div className="savings-grid">{goals.map((goal) => (
        <article className="savings-card" key={goal.id}>
          <div className="savings-card-heading"><div><h3>{goal.name}</h3><span>{goal.isComplete ? "Target tercapai" : `Terkumpul ${goal.progressPercent}%`}</span></div><div className="savings-actions"><button type="button" onClick={() => openGoal(goal)}>Ubah</button><button type="button" onClick={() => void removeGoal(goal)}>Hapus</button></div></div>
          <strong className="savings-total">{formatAmount(goal.savedAmount)}<small> dari {formatAmount(goal.targetAmount)}</small></strong>
          <div className="progress-track" role="progressbar" aria-label={`Progres tabungan ${goal.name}`} aria-valuenow={goal.progressPercent} aria-valuemin={0} aria-valuemax={100}><span className="progress-fill safe" style={{ width: `${goal.progressPercent}%` }} /></div>
          <div className="savings-remaining"><span>{goal.isComplete ? "Target sudah tercapai" : `Kurang ${formatAmount(goal.remainingAmount)}`}</span><button className="primary-button savings-deposit-button" type="button" onClick={() => openContribution(goal)}>+ Catat setoran</button></div>
          {goal.contributions.length ? <ul className="savings-history">{goal.contributions.map((contribution) => <li key={contribution.id}><span><strong>+{formatAmount(contribution.amount)}</strong><small>{new Date(`${contribution.date.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}{contribution.note ? ` · ${contribution.note}` : ""}</small></span><button type="button" aria-label={`Hapus setoran ${formatAmount(contribution.amount)}`} onClick={() => void removeContribution(goal, contribution.id, contribution.amount)}>Hapus</button></li>)}</ul> : <p className="savings-no-history">Belum ada setoran. Catat setoran pertama kapan saja.</p>}
        </article>
      ))}</div> : <div className="savings-empty"><strong>Belum ada target tabungan</strong><p>Buat target, misalnya Rp100.000, lalu catat setoran sedikit demi sedikit sesuai waktumu.</p><button className="secondary-button" type="button" onClick={() => openGoal()}>Buat target tabungan</button></div>}

      {/* Dialog buat/ubah target */}
      {goalDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setGoalDialog(null); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="savings-goal-title"><div className="modal-heading"><div><p className="eyebrow">Tabungan</p><h2 id="savings-goal-title">{goalDialog === "new" ? "Buat target" : "Ubah target"}</h2></div><button className="modal-close" type="button" onClick={() => setGoalDialog(null)} aria-label="Tutup">×</button></div><form onSubmit={submitGoal}><label className="form-label">Nama target<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Dana nikah" maxLength={80} required /></label><label className="form-label">Jumlah target (Rp)<input inputMode="numeric" value={targetInput} onChange={(event) => { const digits = event.target.value.replace(/\D/g, ""); setTargetInput(digits ? integerFormat.format(Number(digits)) : ""); }} placeholder="100.000" required /></label>{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setGoalDialog(null)}>Batal</button><button className="primary-button" type="submit">Simpan target</button></div></form></section></div>}

      {/* Dialog catat setoran */}
      {contributionGoal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setContributionGoal(null); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="savings-contribution-title"><div className="modal-heading"><div><p className="eyebrow">Setoran untuk {contributionGoal.name}</p><h2 id="savings-contribution-title">Catat setoran</h2></div><button className="modal-close" type="button" onClick={() => setContributionGoal(null)} aria-label="Tutup">×</button></div><form onSubmit={submitContribution}><label className="form-label">Jumlah setoran (Rp)<input inputMode="numeric" value={amountInput} onChange={(event) => { const digits = event.target.value.replace(/\D/g, ""); setAmountInput(digits ? integerFormat.format(Number(digits)) : ""); }} placeholder="10.000" required /></label><label className="form-label">Tanggal setoran<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><label className="form-label">Catatan (opsional)<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="Contoh: Setoran mingguan" /></label>{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setContributionGoal(null)}>Batal</button><button className="primary-button" type="submit">Simpan setoran</button></div></form></section></div>}
    </section>
  );
}
