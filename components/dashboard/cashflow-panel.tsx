import { formatAmount } from "@/lib/currency";
import type { ApiDashboardSummary } from "@/lib/api";

// Properti grafik: data tren pemasukan dan pengeluaran per bulan.
type CashflowPanelProps = { trend: ApiDashboardSummary["trend"] };

// Ubah "2026-11" menjadi singkatan bulan (mis. "Nov").
function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", { month: "short" });
}

// Grafik batang pemasukan vs pengeluaran per bulan (6 bulan terakhir) agar mudah dibandingkan.
export function CashflowPanel({ trend }: CashflowPanelProps) {
  // Nilai terbesar menjadi 100% tinggi batang (minimal 1 agar tidak dibagi nol); incomeTotal/expenseTotal untuk selisih bersih.
  const maxValue = Math.max(1, ...trend.flatMap((month) => [month.income, month.expense]));
  const incomeTotal = trend.reduce((sum, month) => sum + month.income, 0);
  const expenseTotal = trend.reduce((sum, month) => sum + month.expense, 0);

  return (
    <section className="panel chart-panel" aria-labelledby="cashflow-title">
      <div className="panel-heading">
        <div><p className="eyebrow">Tren bulanan</p><h2 id="cashflow-title">Arus kas</h2></div>
        <span className="chart-period">6 bulan terakhir</span>
      </div>
      <div className="chart-legend"><span><i className="legend-income" />Pemasukan</span><span><i className="legend-expense" />Pengeluaran</span></div>
      <div className="chart" role="img" aria-label="Grafik pemasukan dan pengeluaran enam bulan terakhir berdasarkan transaksi akun ini.">
        <div className="chart-y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0</span></div>
        {/* Tinggi tiap batang = nilai dibanding nilai terbesar */}
        <div className="chart-plot">
          <div className="chart-gridlines"><i /><i /><i /><i /><i /></div>
          {trend.map((item) => <div className="chart-month" key={item.month}>
            <div className="bar-pair"><i className="bar income-bar" style={{ height: `${Math.round((item.income / maxValue) * 100)}%` }} /><i className="bar expense-bar" style={{ height: `${Math.round((item.expense / maxValue) * 100)}%` }} /></div><span>{monthLabel(item.month)}</span>
          </div>)}
        </div>
      </div>
      <div className="chart-total"><span>Selisih bersih 6 bulan</span><strong>{formatAmount(incomeTotal - expenseTotal)}</strong></div>
    </section>
  );
}
