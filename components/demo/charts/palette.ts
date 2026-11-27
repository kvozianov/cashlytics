/**
 * Series colours for demo charts. Ink and grey first; brand for the one emphasised
 * series; success / destructive only where the datum itself means income or loss.
 */
export const chartColors = {
  /** The main series. */
  ink: 'var(--foreground)',
  /** The comparison series (money out, last year, the average). */
  quiet: 'var(--faint)',
  /** The one emphasised series or the selected datum. */
  emphasis: 'var(--brand)',
  income: 'var(--success)',
  loss: 'var(--destructive)',
  /** Selected column / hover band behind bars. */
  band: 'var(--muted)',
  /** Axis line along the baseline. */
  axis: 'var(--border-strong)',
} as const
