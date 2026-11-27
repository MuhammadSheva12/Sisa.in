import { formatAmount } from "@/lib/currency";
import type { ApiDashboardSummary } from "@/lib/api";

// Properti panel: pengeluaran per kategori bulan ini.
type SpendingPanelProps = {
  spending: ApiDashboardSummary["categorySpending"];
};

// Urutan kategori pengeluaran bulan ini beserta porsinya terhadap total pengeluaran.
export function SpendingPanel({ spending }: SpendingPanelProps) {
  // Total seluruh pengeluaran, dasar untuk menghitung persentase tiap kategori.
  const total = spending.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section className="panel budget-panel" id="anggaran">
      <div className="panel-heading">
        <div><p className="eyebrow">Bulan ini</p><h2>Pengeluaran kategori</h2></div>
        <span className="chart-period">{formatAmount(total)} total</span>
      </div>
      {spending.length ? <div className="budget-list">
        {spending.map((item, index) => {
          const { categoryId, name, amount } = item;
          // Porsi kategori (%) dan warna indikator yang digilir dari empat warna.
          const share = Math.round((amount / total) * 100);
          const color = ["green", "blue", "amber", "violet"][index % 4];
          return <article className="budget-row" key={categoryId}>
            <div className="budget-row-head">
              <div className="budget-name"><span className={`category-dot ${color}`} />{name}</div>
              <span className="budget-status">{share}% dari pengeluaran</span>
            </div>
            <div className="progress-track" role="progressbar" aria-label={`Porsi pengeluaran ${name}`} aria-valuenow={share} aria-valuemin={0} aria-valuemax={100}>
              <span className={`progress-fill ${color}`} style={{ width: `${share}%` }} />
            </div>
            <div className="budget-figures"><span>{formatAmount(amount)}</span></div>
          </article>;
        })}
      </div> : <div className="empty-panel-state">Belum ada pengeluaran tercatat pada bulan ini.</div>}
    </section>
  );
}
