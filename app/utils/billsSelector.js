/**
 * Single source of truth for active recurring expense bills (overdue + due soon).
 * Used by Header bell, Home pill, AttentionQueueCard, and MoneyLeaksFeed so counts
 * and totals always match across every screen.
 */
export function selectPendingBills(planning, { dueSoonDays = 7 } = {}) {
  const recurring = Array.isArray(planning?.recurring) ? planning.recurring : [];
  const activeExpenseBills = recurring.filter(
    (r) => r && r.is_active && r.type === "expense"
  );

  const overdue = activeExpenseBills.filter((r) => Number(r.days_until_due) < 0);
  const dueSoon = activeExpenseBills.filter((r) => {
    const d = Number(r.days_until_due);
    return d >= 0 && d <= dueSoonDays;
  });

  const overdueTotal = overdue.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const dueSoonTotal = dueSoon.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return {
    overdue,
    dueSoon,
    all: [...overdue, ...dueSoon],
    overdueCount: overdue.length,
    dueSoonCount: dueSoon.length,
    totalCount: overdue.length + dueSoon.length,
    overdueTotal,
    dueSoonTotal,
    totalAmount: overdueTotal + dueSoonTotal,
  };
}
