import { formatAmount } from "@/lib/currency";

// Properti ringkasan: total pemasukan, pengeluaran, dan bulan yang ditampilkan (YYYY-MM).
type SummarySectionProps = {
  income: number;
  expense: number;
  month: string;
};

// Tampilkan saldo, total pemasukan, dan total pengeluaran bulan ini dalam tiga kartu.
export function SummarySection({ income, expense, month }: SummarySectionProps) {
  // Nama bulan dan tahun dalam bahasa Indonesia untuk chip periode.
  const period = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(`${month}-01T00:00:00`));
  return (
    <section className="summary-grid" aria-label="Ringkasan bulan ini">
        <article className="summary-card balance-card">
          <div className="summary-topline"><span>Saldo bulan ini</span><span className="period-chip">{period}</span></div>
          <strong className="balance-value">{formatAmount(income - expense)}</strong>
          <div className="balance-foot"><span className="balance-indicator" /> Dari pemasukan dikurangi pengeluaran</div>
        </article>
        <article className="summary-card">
          <div className="summary-topline"><span>Total pemasukan</span><span className="summary-symbol income-symbol" aria-hidden="true">↙</span></div>
          <strong>{formatAmount(income)}</strong>
          <span className="summary-caption">Bulan ini</span>
        </article>
        <article className="summary-card">
          <div className="summary-topline"><span>Total pengeluaran</span><span className="summary-symbol expense-symbol" aria-hidden="true">↗</span></div>
          <strong>{formatAmount(expense)}</strong>
          <span className="summary-caption">Bulan ini</span>
        </article>
      </section>
  );
}
