import { MerchantRuleService } from "./MerchantRuleService.js";
import { getPeriodStartEnd } from "../../utils/dateBounds.js";
import { convertCurrency } from "../../utils/currencyFormat.js";

/**
 * Computes date ranges and aggregated financial analytics across periods,
 * wallets, spending categories, salary cycles, merchant intelligence, and friend splits.
 */
export class AnalyticsService {
  constructor(transactionRepo, categoryRepo, walletRepo) {
    this.transactionRepo = transactionRepo;
    this.categoryRepo = categoryRepo;
    this.walletRepo = walletRepo;
  }

  getPeriodBounds(period = "this_month", referenceTransactions = []) {
    if (period === "salary_cycle") {
      // Find latest salary credit to anchor payday-to-payday cycle
      const salaryTxns = (referenceTransactions || [])
        .filter((tx) => {
          const meta = tx.meta || tx.transaction || {};
          const isSalary =
            Boolean(meta.is_salary) ||
            tx.category?.name?.toLowerCase() === "salary" ||
            /ADMINWARE|SALARY/i.test(`${tx.payee || meta.payee || ""} ${tx.note || meta.note || ""}`);
          return tx.type === "income" && isSalary;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      if (salaryTxns.length > 0) {
        const latestSalary = salaryTxns[0];
        const salaryDate = new Date(latestSalary.createdAt);
        const start = new Date(salaryDate.getFullYear(), salaryDate.getMonth(), salaryDate.getDate(), 0, 0, 0, 0);
        // Next projected salary date (approx 1 month later)
        const nextSalaryDate = new Date(salaryDate.getFullYear(), salaryDate.getMonth() + 1, salaryDate.getDate(), 23, 59, 59, 999);
        return {
          start,
          end: nextSalaryDate,
          isSalaryCycle: true,
          salaryAmount: latestSalary.amount,
          payday: salaryDate.getDate(),
          lastSalaryDate: start.toISOString(),
          nextSalaryDate: nextSalaryDate.toISOString(),
        };
      }
    }

    const base = getPeriodStartEnd(period);
    return {
      ...base,
      isSalaryCycle: false,
    };
  }

  isExcluded(tx) {
    const meta = tx?.meta || tx?.transaction || {};
    return Boolean(meta.exclude_from_totals);
  }

  summarizeTotals(transactions) {
    let income = 0;
    let expense = 0;
    let transfers = 0;
    let reversals = 0;

    for (const tx of transactions) {
      if (this.isExcluded(tx)) continue;
      const meta = tx.meta || tx.transaction || {};
      const payee = tx.payee || meta.payee || "";
      const note = tx.note || meta.note || "";
      const isReversal =
        Boolean(meta.is_reversal) ||
        tx.category?.name === "Refund / Reversal" ||
        payee.toLowerCase().startsWith("reversal:") ||
        note.toUpperCase().startsWith("REV-UPI");

      if (isReversal) {
        reversals += tx.amount;
      } else if (tx.type === "income") {
        income += tx.amount;
      } else if (tx.type === "transfer") {
        transfers += tx.amount;
      } else {
        expense += tx.amount;
      }
    }

    // Net out reversal refunds so failed transactions don't inflate expense or income totals
    const netExpense = Math.max(0, expense - reversals);

    return {
      income,
      expense: netExpense,
      grossExpense: expense,
      reversals,
      transfers,
      balance: income - netExpense,
      count: transactions.length,
    };
  }

  percentDelta(current, previous) {
    if (previous === 0) return current === 0 ? 0 : 100;
    return Math.round(((current - previous) / Math.abs(previous)) * 100);
  }

  computeSplitsSummary(allTransactions) {
    const splitsSummary = {
      totalLent: 0,
      totalBorrowed: 0,
      totalSettled: 0,
      byPerson: [],
    };
    const personMap = new Map();

    for (const tx of allTransactions) {
      const meta = tx.meta || tx.transaction || {};
      const combinedText = `${tx.note || meta.note || ""} ${tx.payee || meta.payee || ""}`;
      const isSplit =
        Boolean(meta.is_split) ||
        /LENDING|LENT|BORROW|HOMIES|SPLIT|ROOMMATE/i.test(combinedText);
      if (!isSplit) continue;

      const rawPerson = meta.split_person || tx.payee || meta.payee || "Friend";
      const person = MerchantRuleService.titleCase(rawPerson);
      const splitType =
        meta.split_type || (tx.type === "income" ? "settlement" : "lent");
      const isSettled = Boolean(meta.settled);

      if (!personMap.has(person)) {
        personMap.set(person, {
          person,
          lent: 0,
          borrowed: 0,
          settled: 0,
          balance: 0, // positive = they owe user, negative = user owes them
          transactionCount: 0,
          transactions: [],
          lastDate: tx.createdAt,
        });
      }

      const pEntry = personMap.get(person);
      pEntry.transactionCount += 1;
      pEntry.transactions.push({
        id: tx.id,
        date: tx.createdAt,
        amount: tx.amount,
        type: splitType,
        note: meta.note || meta.payee,
        settled: isSettled,
      });

      if (splitType === "lent") {
        if (!isSettled) {
          splitsSummary.totalLent += tx.amount;
          pEntry.lent += tx.amount;
          pEntry.balance += tx.amount;
        } else {
          splitsSummary.totalSettled += tx.amount;
          pEntry.settled += tx.amount;
        }
      } else if (splitType === "borrowed") {
        if (!isSettled) {
          splitsSummary.totalBorrowed += tx.amount;
          pEntry.borrowed += tx.amount;
          pEntry.balance -= tx.amount;
        } else {
          splitsSummary.totalSettled += tx.amount;
          pEntry.settled += tx.amount;
        }
      } else if (splitType === "settlement") {
        splitsSummary.totalSettled += tx.amount;
        pEntry.settled += tx.amount;
        pEntry.balance -= tx.amount;
      }
    }

    splitsSummary.byPerson = Array.from(personMap.values())
      .map((p) => ({
        ...p,
        status: p.balance > 0 ? "owes_you" : p.balance < 0 ? "you_owe" : "settled",
      }))
      .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));

    return splitsSummary;
  }

  static getMicroSpendThreshold(currency = "INR") {
    const thresholds = { INR: 200, USD: 5, EUR: 5, GBP: 4 };
    return thresholds[String(currency || "INR").toUpperCase()] ?? 200;
  }

  computeMerchantIntelligence(periodTransactions, currentExpense, currency = "INR") {
    const microThreshold = AnalyticsService.getMicroSpendThreshold(currency);
    const merchantMap = new Map();
    let microSpendCount = 0;
    let microSpendTotal = 0;
    const microMerchantMap = new Map();

    for (const tx of periodTransactions) {
      if (tx.type !== "expense" || this.isExcluded(tx)) continue;
      const rawPayee = tx.payee || tx.meta?.payee || tx.transaction?.payee || tx.note || "Unknown";
      const payee = MerchantRuleService.titleCase(rawPayee.slice(0, 40));
      const catName = tx.category?.name || "Uncategorized";

      if (!merchantMap.has(payee)) {
        merchantMap.set(payee, {
          name: payee,
          category: catName,
          totalSpent: 0,
          transactionCount: 0,
          avgTicketSize: 0,
        });
      }
      const m = merchantMap.get(payee);
      m.totalSpent += tx.amount;
      m.transactionCount += 1;

      if (tx.amount <= microThreshold) {
        microSpendCount += 1;
        microSpendTotal += tx.amount;
        microMerchantMap.set(payee, (microMerchantMap.get(payee) || 0) + tx.amount);
      }
    }

    for (const m of merchantMap.values()) {
      m.avgTicketSize = Math.round(m.totalSpent / m.transactionCount);
    }

    const topMerchants = Array.from(merchantMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 8);

    const topMicroSpots = Array.from(microMerchantMap.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const microSpendSummary = {
      threshold: microThreshold,
      count: microSpendCount,
      totalAmount: microSpendTotal,
      percentOfExpenses:
        currentExpense > 0 ? Math.round((microSpendTotal / currentExpense) * 100) : 0,
      topMicroSpots,
      avgMicroSpend: microSpendCount > 0 ? Math.round(microSpendTotal / microSpendCount) : 0,
    };

    return { topMerchants, microSpendSummary };
  }

  computePeriodDrivers(periodTransactions, previousTransactions) {
    const sumByCategory = (txs) => {
      const map = new Map();
      for (const tx of txs) {
        if (tx.type !== "expense" || this.isExcluded(tx)) continue;
        const cat = tx.category?.name || "Uncategorized";
        map.set(cat, (map.get(cat) || 0) + tx.amount);
      }
      return map;
    };

    const sumByMerchant = (txs) => {
      const map = new Map();
      for (const tx of txs) {
        if (tx.type !== "expense" || this.isExcluded(tx)) continue;
        const rawPayee = tx.payee || tx.meta?.payee || tx.transaction?.payee || tx.note || "Unknown";
        const payee = MerchantRuleService.titleCase(rawPayee.slice(0, 40));
        map.set(payee, (map.get(payee) || 0) + tx.amount);
      }
      return map;
    };

    const currCat = sumByCategory(periodTransactions);
    const prevCat = sumByCategory(previousTransactions);
    const allCats = new Set([...currCat.keys(), ...prevCat.keys()]);
    const topCategoryDrivers = Array.from(allCats)
      .map((name) => {
        const current = currCat.get(name) || 0;
        const previous = prevCat.get(name) || 0;
        const delta = Math.round((current - previous) * 100) / 100;
        return {
          name,
          current,
          previous,
          delta,
          deltaPercent: this.percentDelta(current, previous),
        };
      })
      .filter((d) => d.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 6);

    const currMerch = sumByMerchant(periodTransactions);
    const prevMerch = sumByMerchant(previousTransactions);
    const allMerchants = new Set([...currMerch.keys(), ...prevMerch.keys()]);
    const topMerchantDrivers = Array.from(allMerchants)
      .map((name) => {
        const current = currMerch.get(name) || 0;
        const previous = prevMerch.get(name) || 0;
        const delta = Math.round((current - previous) * 100) / 100;
        return { name, current, previous, delta };
      })
      .filter((d) => d.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 5);

    const currSummary = this.summarizeTotals(periodTransactions);
    const prevSummary = this.summarizeTotals(previousTransactions);

    return {
      expenseDelta: Math.round((currSummary.expense - prevSummary.expense) * 100) / 100,
      incomeDelta: Math.round((currSummary.income - prevSummary.income) * 100) / 100,
      topCategoryDrivers,
      topMerchantDrivers,
    };
  }

  computeMonthlyTrajectory(allTransactions, months = 6) {
    const now = new Date();
    const buckets = [];
    const bucketMap = new Map();

    for (let i = months - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const entry = { monthKey: key, label, income: 0, expense: 0, net: 0, savingsRate: 0 };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }

    for (const tx of allTransactions) {
      if (tx.type === "transfer" || this.isExcluded(tx)) continue;
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = bucketMap.get(key);
      if (!entry) continue;
      if (tx.type === "income") entry.income += tx.amount;
      else entry.expense += tx.amount;
    }

    for (const entry of buckets) {
      entry.income = Math.round(entry.income * 100) / 100;
      entry.expense = Math.round(entry.expense * 100) / 100;
      entry.net = Math.round((entry.income - entry.expense) * 100) / 100;
      entry.savingsRate =
        entry.income > 0 ? Math.round(((entry.income - entry.expense) / entry.income) * 100) : 0;
    }

    return buckets;
  }

  detectSubscriptions(allTransactions) {
    const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000;
    const byPayee = new Map();

    for (const tx of allTransactions) {
      if (tx.type !== "expense" || tx.amount <= 0) continue;
      const time = new Date(tx.createdAt).getTime();
      if (Number.isNaN(time) || time < cutoff) continue;
      const rawPayee = tx.payee || tx.meta?.payee || tx.transaction?.payee || "";
      const payee = MerchantRuleService.titleCase(rawPayee.slice(0, 40));
      if (!payee || payee === "Transaction" || payee === "Unknown") continue;

      if (!byPayee.has(payee)) byPayee.set(payee, []);
      byPayee.get(payee).push({
        amount: tx.amount,
        time,
        date: new Date(time).toISOString().slice(0, 10),
        monthKey: new Date(time).toISOString().slice(0, 7),
        category: tx.category?.name || "Bills & Utilities",
        wallet: tx.wallet?.name || "Cash",
      });
    }

    const detected = [];
    for (const [payee, list] of byPayee.entries()) {
      if (list.length < 2) continue;
      const distinctMonths = new Set(list.map((i) => i.monthKey));
      if (distinctMonths.size < 2 && list.length < 3) continue;

      const sorted = list.slice().sort((a, b) => a.time - b.time);
      const amounts = sorted.map((i) => i.amount);
      const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
      if (avg <= 0) continue;
      const maxSpread = Math.max(...amounts.map((a) => Math.abs(a - avg) / avg));
      if (maxSpread > 0.25) continue;

      const intervals = [];
      for (let i = 1; i < sorted.length; i += 1) {
        intervals.push((sorted[i].time - sorted[i - 1].time) / (1000 * 60 * 60 * 24));
      }
      const avgDays = intervals.length
        ? intervals.reduce((s, d) => s + d, 0) / intervals.length
        : 30;
      if (avgDays < 5 || avgDays > 100) continue;

      const estimatedFrequency =
        avgDays <= 10 ? "weekly" : avgDays <= 18 ? "biweekly" : avgDays <= 45 ? "monthly" : "quarterly";
      const multiplier =
        estimatedFrequency === "weekly" ? 52 : estimatedFrequency === "biweekly" ? 26 : estimatedFrequency === "monthly" ? 12 : 4;
      const latest = sorted[sorted.length - 1];

      detected.push({
        payee,
        avgAmount: Math.round(avg * 100) / 100,
        count: list.length,
        estimatedFrequency,
        lastDate: latest.date,
        category: latest.category,
        wallet: latest.wallet,
        annualCost: Math.round(avg * multiplier * 100) / 100,
      });
    }

    return detected.sort((a, b) => b.annualCost - a.annualCost).slice(0, 8);
  }

  computeTriageSummary(periodTransactions) {
    let uncategorizedCount = 0;
    let uncategorizedTotal = 0;
    let missingPayeeCount = 0;

    for (const tx of periodTransactions) {
      if (tx.type === "transfer" || this.isExcluded(tx)) continue;
      const cat = tx.category?.name || "Uncategorized";
      if (cat === "Uncategorized") {
        uncategorizedCount += 1;
        uncategorizedTotal += tx.amount;
      }
      const payee = tx.payee || tx.meta?.payee || tx.transaction?.payee || "";
      if (!payee || payee === "Transaction" || payee === "Unknown") {
        missingPayeeCount += 1;
      }
    }

    return {
      uncategorizedCount,
      uncategorizedTotal: Math.round(uncategorizedTotal * 100) / 100,
      missingPayeeCount,
    };
  }

  computeWeeklyDigest(allTransactions) {
    const nowMs = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const thisWeekStart = nowMs - weekMs;
    const lastWeekStart = nowMs - 2 * weekMs;

    let thisWeekExpense = 0;
    let lastWeekExpense = 0;
    const catTotals = new Map();

    for (const tx of allTransactions) {
      if (tx.type !== "expense" || this.isExcluded(tx)) continue;
      const t = new Date(tx.createdAt).getTime();
      if (Number.isNaN(t)) continue;
      if (t >= thisWeekStart && t <= nowMs) {
        thisWeekExpense += tx.amount;
        const cat = tx.category?.name || "Uncategorized";
        catTotals.set(cat, (catTotals.get(cat) || 0) + tx.amount);
      } else if (t >= lastWeekStart && t < thisWeekStart) {
        lastWeekExpense += tx.amount;
      }
    }

    const topEntry = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1])[0];
    const topCategory = topEntry ? topEntry[0] : null;
    const topCategoryShare =
      topEntry && thisWeekExpense > 0 ? Math.round((topEntry[1] / thisWeekExpense) * 100) : 0;

    return {
      thisWeekExpense: Math.round(thisWeekExpense * 100) / 100,
      lastWeekExpense: Math.round(lastWeekExpense * 100) / 100,
      delta: Math.round((thisWeekExpense - lastWeekExpense) * 100) / 100,
      topCategory,
      topCategoryShare,
    };
  }

  async getDashboardOverview(userId, period = "this_month", currency = "INR") {
    const [allTransactions, registeredCategories, registeredWallets] = await Promise.all([
      this.transactionRepo.findInDateRange(userId, null, null, null),
      this.categoryRepo.findAllForUser(userId),
      this.walletRepo.findAllForUser(userId),
    ]);

    const bounds = this.getPeriodBounds(period, allTransactions);
    const { start, end } = bounds;

    const prevBounds =
      period === "last_month"
        ? {
            start: new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1, 0, 0, 0, 0),
            end: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 0, 23, 59, 59, 999),
          }
        : this.getPeriodBounds("last_month");

    const periodTransactions = allTransactions.filter((tx) => {
      const time = new Date(tx.createdAt).getTime();
      if (start && time < start.getTime()) return false;
      if (end && time > end.getTime()) return false;
      return true;
    });

    const previousTransactions =
      period === "all_time"
        ? []
        : allTransactions.filter((tx) => {
            const time = new Date(tx.createdAt).getTime();
            return time >= prevBounds.start.getTime() && time <= prevBounds.end.getTime();
          });

    const currentSummary = this.summarizeTotals(periodTransactions);
    const previousSummary = this.summarizeTotals(previousTransactions);
    const allTimeSummary = this.summarizeTotals(allTransactions);

    // Monthly or Salary-Cycle spending pace calculation
    const now = new Date();
    let daysElapsed = Math.max(1, now.getDate());
    let daysRemaining = Math.max(1, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1);
    let totalCycleDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    if (bounds.isSalaryCycle && bounds.start && bounds.end) {
      const totalMs = bounds.end.getTime() - bounds.start.getTime();
      totalCycleDays = Math.max(1, Math.round(totalMs / (1000 * 60 * 60 * 24)));
      const elapsedMs = Math.max(0, now.getTime() - bounds.start.getTime());
      daysElapsed = Math.max(1, Math.min(totalCycleDays, Math.round(elapsedMs / (1000 * 60 * 60 * 24))));
      daysRemaining = Math.max(1, totalCycleDays - daysElapsed);
    }

    const configuredBudgetTotal = registeredCategories
      .filter((c) => c.type !== "income" && c.name?.trim().toLowerCase() !== "transfer")
      .reduce((sum, c) => sum + (Number(c.monthlyBudget) || 0), 0);

    const spendingCap =
      bounds.isSalaryCycle && bounds.salaryAmount
        ? bounds.salaryAmount
        : configuredBudgetTotal > 0
        ? configuredBudgetTotal
        : currentSummary.income;

    const remainingBudget = spendingCap - currentSummary.expense;
    const dailyAllowance =
      spendingCap > 0 && remainingBudget > 0
        ? Math.round((remainingBudget / daysRemaining) * 100) / 100
        : 0;
    const utilizationPercent =
      spendingCap > 0
        ? Math.min(100, Math.round((currentSummary.expense / spendingCap) * 100))
        : currentSummary.expense > 0
        ? 100
        : 0;
    const avgDailySpend = Math.round((currentSummary.expense / daysElapsed) * 100) / 100;
    const projectedMonthSpend = Math.round(avgDailySpend * totalCycleDays);
    const savingsRate =
      currentSummary.income > 0
        ? Math.round(((currentSummary.income - currentSummary.expense) / currentSummary.income) * 100)
        : 0;

    // Daily cashflow trend
    const isCustom = bounds.isCustom;
    const trendEndDate =
      (period === "last_month" || isCustom) && end
        ? new Date(end.getFullYear(), end.getMonth(), end.getDate())
        : new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let trendDays = 14;
    if (isCustom && start && end) {
      const diffMs = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays > 0 && diffDays <= 31) {
        trendDays = diffDays;
      } else if (diffDays > 31) {
        trendDays = 30;
      }
    }

    const dailyMap = new Map();
    const dailyMerchantMap = new Map();
    const trendKeys = [];
    for (let i = trendDays - 1; i >= 0; i -= 1) {
      const d = new Date(trendEndDate);
      d.setDate(trendEndDate.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      trendKeys.push(key);
      dailyMap.set(key, { date: key, label, income: 0, expense: 0, topMerchant: null });
    }
    for (const tx of periodTransactions) {
      if (tx.type === "transfer" || this.isExcluded(tx)) continue;
      const d = new Date(tx.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      const bucket = dailyMap.get(key);
      if (!bucket) continue;
      if (tx.type === "income") bucket.income += tx.amount;
      else {
        bucket.expense += tx.amount;
        const rawPayee = tx.payee || tx.meta?.payee || tx.transaction?.payee || tx.note || "";
        const payee = rawPayee ? MerchantRuleService.titleCase(String(rawPayee).slice(0, 32)) : "";
        if (payee && payee !== "Unknown" && payee !== "Transfer") {
          if (!dailyMerchantMap.has(key)) dailyMerchantMap.set(key, new Map());
          const mMap = dailyMerchantMap.get(key);
          mMap.set(payee, (mMap.get(payee) || 0) + tx.amount);
        }
      }
    }
    for (const [key, mMap] of dailyMerchantMap.entries()) {
      const top = Array.from(mMap.entries()).sort((a, b) => b[1] - a[1])[0];
      if (top && dailyMap.has(key)) {
        dailyMap.get(key).topMerchant = top[0];
      }
    }
    const dailyTrend = trendKeys.map((k) => dailyMap.get(k));

    // Wallet balances
    const walletMap = new Map();
    const ensureWalletEntry = (
      name,
      type = "account",
      openingBalance = 0,
      id = name,
      creditLimit = 0,
      statementDay = null,
      dueDay = null,
      walletCurrency = currency
    ) => {
      if (!walletMap.has(name)) {
        walletMap.set(name, {
          id,
          name,
          type,
          currency: String(walletCurrency || currency || "INR").toUpperCase(),
          openingBalance,
          creditLimit,
          statementDay,
          dueDay,
          balance: openingBalance,
          earned: 0,
          spent: 0,
          transferredIn: 0,
          transferredOut: 0,
          transactionCount: 0,
        });
      }
      return walletMap.get(name);
    };

    let totalOpeningBalance = 0;
    for (const w of registeredWallets) {
      const opening = Number(w.openingBalance ?? 0);
      const wCurr = w.currency || currency || "INR";
      totalOpeningBalance += convertCurrency(opening, wCurr, currency);
      ensureWalletEntry(
        w.name,
        w.type,
        opening,
        w.id,
        Number(w.creditLimit || 0),
        w.statementDay ?? null,
        w.dueDay ?? null,
        wCurr
      );
    }

    for (const tx of allTransactions) {
      const walletName = tx.wallet?.name || "Cash";
      const entry = ensureWalletEntry(walletName);
      entry.transactionCount += 1;

      const time = new Date(tx.createdAt).getTime();
      const inPeriod = (!start || time >= start.getTime()) && (!end || time <= end.getTime());

      if (tx.type === "transfer") {
        entry.balance -= tx.amount;
        if (inPeriod) entry.transferredOut += tx.amount;

        const destName = tx.toWallet?.name;
        if (destName) {
          const destEntry = ensureWalletEntry(destName);
          destEntry.transactionCount += 1;
          destEntry.balance += tx.amount;
          if (inPeriod) destEntry.transferredIn += tx.amount;
        }
      } else if (tx.type === "income") {
        entry.balance += tx.amount;
        if (inPeriod) entry.earned += tx.amount;
      } else {
        entry.balance -= tx.amount;
        if (inPeriod) entry.spent += tx.amount;
      }
    }

    let totalAssets = 0;
    let totalLiabilities = 0;
    let liquidAssets = 0;
    let investmentAssets = 0;
    for (const w of walletMap.values()) {
      const convertedBal = convertCurrency(w.balance, w.currency, currency);
      w.convertedBalance = convertedBal;
      if (w.type === "credit") {
        // Credit card debt is when balance < 0, or net spent
        const debt = convertedBal < 0 ? Math.abs(convertedBal) : 0;
        totalLiabilities += debt;
        if (convertedBal > 0) {
          totalAssets += convertedBal;
          liquidAssets += convertedBal;
        }
        w.creditUtilization =
          w.creditLimit > 0
            ? Math.min(100, Math.round((Math.abs(Math.min(0, w.balance)) / w.creditLimit) * 100))
            : 0;
        w.availableCredit =
          w.creditLimit > 0 ? Math.max(0, w.creditLimit - Math.abs(Math.min(0, w.balance))) : 0;
      } else if (w.type === "investment") {
        if (convertedBal >= 0) {
          totalAssets += convertedBal;
          investmentAssets += convertedBal;
        } else {
          totalLiabilities += Math.abs(convertedBal);
        }
      } else {
        if (convertedBal >= 0) {
          totalAssets += convertedBal;
          liquidAssets += convertedBal;
        } else {
          totalLiabilities += Math.abs(convertedBal);
        }
      }
    }
    const netWorth = Math.round((totalAssets - totalLiabilities) * 100) / 100;

    const wallets = Array.from(walletMap.values()).sort(
      (a, b) => Math.abs(b.balance) - Math.abs(a.balance)
    );

    const availableBalance = totalOpeningBalance + allTimeSummary.balance;

    // Category & Subcategory breakdown
    const parentCategories = registeredCategories.filter((c) => !c.parentId);
    const subcategoriesByParentId = new Map();
    for (const c of registeredCategories) {
      if (c.parentId) {
        if (!subcategoriesByParentId.has(c.parentId)) {
          subcategoriesByParentId.set(c.parentId, []);
        }
        subcategoriesByParentId.get(c.parentId).push(c);
      }
    }

    const parentLookup = new Map(
      parentCategories.map((c) => [c.name, c])
    );
    const parentLookupLower = new Map(
      parentCategories.map((c) => [c.name.toLowerCase(), c])
    );

    const categoryTotals = new Map();
    const categoryCounts = new Map();
    const categoryMerchantTotals = new Map();
    const subcategoryTotals = new Map();
    const subcategoryCounts = new Map();
    let totalExpense = 0;

    for (const tx of periodTransactions) {
      if (tx.type !== "expense" || this.isExcluded(tx)) continue;
      const splits = Array.isArray(tx.splits) && tx.splits.length > 0
        ? tx.splits
        : Array.isArray(tx.meta?.splits) && tx.meta.splits.length > 0
        ? tx.meta.splits
        : null;

      if (splits) {
        for (const split of splits) {
          const splitAmount = Number(split.amount) || 0;
          if (splitAmount <= 0) continue;
          const catName =
            typeof split.category === "string"
              ? split.category
              : split.category?.name || "Uncategorized";
          const subName =
            typeof split.subcategory === "string"
              ? split.subcategory
              : split.subcategory?.name || null;

          categoryTotals.set(catName, (categoryTotals.get(catName) || 0) + splitAmount);
          categoryCounts.set(catName, (categoryCounts.get(catName) || 0) + 1);
          totalExpense += splitAmount;

          if (subName) {
            const key = `${catName}:::${subName}`;
            subcategoryTotals.set(key, (subcategoryTotals.get(key) || 0) + splitAmount);
            subcategoryCounts.set(key, (subcategoryCounts.get(key) || 0) + 1);
          }
        }
      } else {
        const catName = tx.category?.name || "Uncategorized";
        const subName =
          tx.subcategory?.name ||
          tx.meta?.subcategory?.name ||
          tx.meta?.subcategory ||
          null;

        categoryTotals.set(catName, (categoryTotals.get(catName) || 0) + tx.amount);
        categoryCounts.set(catName, (categoryCounts.get(catName) || 0) + 1);
        totalExpense += tx.amount;

        const rawPayee = tx.payee || tx.meta?.payee || tx.transaction?.payee || tx.note || "";
        const payee = rawPayee ? MerchantRuleService.titleCase(String(rawPayee).slice(0, 32)) : "";
        if (payee && payee !== "Unknown" && payee !== "Transfer") {
          if (!categoryMerchantTotals.has(catName)) categoryMerchantTotals.set(catName, new Map());
          const cmMap = categoryMerchantTotals.get(catName);
          cmMap.set(payee, (cmMap.get(payee) || 0) + tx.amount);
        }

        if (subName) {
          const key = `${catName}:::${subName}`;
          subcategoryTotals.set(key, (subcategoryTotals.get(key) || 0) + tx.amount);
          subcategoryCounts.set(key, (subcategoryCounts.get(key) || 0) + 1);
        }
      }
    }

    const categoryBreakdown = Array.from(categoryTotals.entries())
      .map(([name, spent]) => {
        const parent = parentLookup.get(name) || parentLookupLower.get(name.toLowerCase());
        const budget = parent?.monthlyBudget || 0;
        const rollover = Boolean(parent?.rollover);

        let carryover = 0;
        if (rollover && budget > 0 && period !== "all_time") {
          const prevSpent = previousTransactions
            .filter((tx) => {
              if (tx.type !== "expense") return false;
              const cName = tx.category?.name || tx.meta?.category?.name;
              return cName === name;
            })
            .reduce((sum, tx) => sum + tx.amount, 0);
          carryover = budget - prevSpent;
        }

        const effectiveBudget = Math.max(0, budget + carryover);
        const sharePercent = totalExpense > 0 ? Math.round((spent / totalExpense) * 100) : 0;
        const compareBudget = effectiveBudget > 0 ? effectiveBudget : budget;
        const budgetPercent = compareBudget > 0 ? Math.min(100, Math.round((spent / compareBudget) * 100)) : sharePercent;

        // Subcategories breakdown under this parent
        const registeredSubs = parent ? subcategoriesByParentId.get(parent.id) || [] : [];
        const subMap = new Map();

        // 1. Registered subcategories
        for (const sub of registeredSubs) {
          const subKey = `${name}:::${sub.name}`;
          const subSpent = subcategoryTotals.get(subKey) || 0;
          const subCount = subcategoryCounts.get(subKey) || 0;
          const subBudget = sub.monthlyBudget || 0;
          const subBudgetPct = subBudget > 0 ? Math.min(100, Math.round((subSpent / subBudget) * 100)) : (spent > 0 ? Math.round((subSpent / spent) * 100) : 0);
          subMap.set(sub.name, {
            id: sub.id,
            name: sub.name,
            spent: subSpent,
            count: subCount,
            budget: subBudget,
            budgetPercent: subBudgetPct,
            overBudget: subBudget > 0 && subSpent > subBudget,
          });
        }

        // 2. Any additional subcategories seen in transactions
        for (const [key, subSpent] of subcategoryTotals.entries()) {
          const [cat, subName] = key.split(":::");
          if (cat === name && !subMap.has(subName)) {
            subMap.set(subName, {
              id: subName,
              name: subName,
              spent: subSpent,
              count: subcategoryCounts.get(key) || 0,
              budget: 0,
              budgetPercent: spent > 0 ? Math.round((subSpent / spent) * 100) : 0,
              overBudget: false,
            });
          }
        }

        const subcategories = Array.from(subMap.values()).sort((a, b) => b.spent - a.spent);
        const catMerchants = categoryMerchantTotals.get(name);
        const topCatMerchant = catMerchants
          ? Array.from(catMerchants.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null
          : null;

        return {
          id: parent?.id || name,
          name,
          spent,
          count: categoryCounts.get(name) || 0,
          topMerchant: topCatMerchant,
          budget,
          effectiveBudget,
          carryover,
          rollover,
          color: parent?.color || null,
          icon: parent?.icon || null,
          sharePercent,
          budgetPercent,
          overBudget: (compareBudget > 0 && spent > compareBudget),
          subcategories,
        };
      })
      .sort((a, b) => b.spent - a.spent);

    // Compute splits & merchant intelligence
    const splitsSummary = this.computeSplitsSummary(allTransactions);
    const { topMerchants, microSpendSummary } = this.computeMerchantIntelligence(
      periodTransactions,
      currentSummary.expense,
      currency
    );
    const periodDrivers = this.computePeriodDrivers(
      periodTransactions,
      previousTransactions
    );
    const monthlyTrajectory = this.computeMonthlyTrajectory(allTransactions, 6);
    const detectedSubscriptions = this.detectSubscriptions(allTransactions);
    const triageSummary = this.computeTriageSummary(periodTransactions);
    const receivables = splitsSummary.totalOwedToYou || 0;
    const payables = splitsSummary.totalYouOwe || 0;
    const trueNetWorth = Math.round((netWorth + receivables - payables) * 100) / 100;

    // Compute Day of Week Profile (Mon-Sun)
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dayMap = dayNames.map((day, idx) => ({
      day,
      dayIndex: idx,
      totalSpent: 0,
      count: 0,
      avgSpent: 0,
    }));

    let weekdayTotal = 0;
    let weekendTotal = 0;
    let weekdayCount = 0;
    let weekendCount = 0;

    for (const tx of periodTransactions) {
      if (tx.type !== "expense" || this.isExcluded(tx)) continue;
      const d = new Date(tx.createdAt);
      const dayIdx = d.getDay();
      const isWeekend = dayIdx === 0 || dayIdx === 6;
      dayMap[dayIdx].totalSpent += tx.amount;
      dayMap[dayIdx].count += 1;
      if (isWeekend) {
        weekendTotal += tx.amount;
        weekendCount += 1;
      } else {
        weekdayTotal += tx.amount;
        weekdayCount += 1;
      }
    }

    for (const entry of dayMap) {
      entry.avgSpent = entry.count > 0 ? Math.round(entry.totalSpent / entry.count) : 0;
    }

    // Ordered Mon -> Sun
    const orderedDays = [
      dayMap[1], dayMap[2], dayMap[3], dayMap[4], dayMap[5], dayMap[6], dayMap[0]
    ];
    const netExp = currentSummary.expense;
    const weekendPercent = netExp > 0 ? Math.round((weekendTotal / netExp) * 100) : 0;
    const weekdayAvg = weekdayCount > 0 ? Math.round(weekdayTotal / weekdayCount) : 0;
    const weekendAvg = weekendCount > 0 ? Math.round(weekendTotal / weekendCount) : 0;

    const dayOfWeekProfile = {
      days: orderedDays,
      weekdayTotal,
      weekendTotal,
      weekdayAvg,
      weekendAvg,
      weekendPercent,
    };

    // Compute Calendar Heatmap (daily activity map)
    const heatEnd = bounds.end || now;
    const heatStart = bounds.start || new Date(heatEnd.getFullYear(), heatEnd.getMonth(), 1);
    const heatMap = new Map();
    const cur = new Date(heatStart);
    cur.setHours(0, 0, 0, 0);
    const endLimit = new Date(heatEnd);
    endLimit.setHours(23, 59, 59, 999);

    let dayCounter = 0;
    const maxDays = 45;
    while (cur <= endLimit && dayCounter < maxDays) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, "0");
      const dt = String(cur.getDate()).padStart(2, "0");
      const dateKey = `${y}-${m}-${dt}`;
      heatMap.set(dateKey, {
        date: dateKey,
        day: cur.getDate(),
        month: cur.getMonth() + 1,
        year: cur.getFullYear(),
        dayOfWeek: cur.getDay(),
        expense: 0,
        income: 0,
        count: 0,
        topPayees: [],
      });
      cur.setDate(cur.getDate() + 1);
      dayCounter += 1;
    }

    for (const tx of periodTransactions) {
      if (tx.type === "transfer" || this.isExcluded(tx)) continue;
      const d = new Date(tx.createdAt);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      const dateKey = `${y}-${m}-${dt}`;
      const cell = heatMap.get(dateKey);
      if (cell) {
        if (tx.type === "income") {
          cell.income += tx.amount;
        } else {
          cell.expense += tx.amount;
          cell.count += 1;
          const payee = tx.payee || tx.meta?.payee || tx.note || "Expense";
          if (cell.topPayees.length < 3) {
            cell.topPayees.push({ payee, amount: tx.amount });
          }
        }
      }
    }

    const calendarHeatmap = Array.from(heatMap.values());

    // Compute Tag Breakdown
    const tagMap = new Map();
    for (const tx of periodTransactions) {
      if (tx.type !== "expense" || this.isExcluded(tx)) continue;
      const tags = Array.isArray(tx.tags)
        ? tx.tags
        : Array.isArray(tx.meta?.tags)
        ? tx.meta.tags
        : [];
      for (const t of tags) {
        if (!t) continue;
        const cleanTag = t.startsWith("#") ? t : `#${t}`;
        if (!tagMap.has(cleanTag)) {
          tagMap.set(cleanTag, { tag: cleanTag, spent: 0, count: 0 });
        }
        const item = tagMap.get(cleanTag);
        item.spent += tx.amount;
        item.count += 1;
      }
    }
    const tagBreakdown = Array.from(tagMap.values()).sort((a, b) => b.spent - a.spent);

    const budgetHistory = monthlyTrajectory.map((m) => ({
      monthKey: m.monthKey,
      label: m.label,
      spent: m.expense,
      budget: configuredBudgetTotal,
    }));

    const incomeByCat = new Map();
    const incomeCounts = new Map();
    for (const tx of periodTransactions) {
      if (tx.type !== "income" || this.isExcluded(tx)) continue;
      const cat = tx.category?.name || "Salary";
      incomeByCat.set(cat, (incomeByCat.get(cat) || 0) + tx.amount);
      incomeCounts.set(cat, (incomeCounts.get(cat) || 0) + 1);
    }
    const incomeBreakdown = Array.from(incomeByCat.entries())
      .map(([name, spent]) => {
        const metaCat = registeredCategories.find(
          (c) => c.name?.toLowerCase() === name.toLowerCase()
        );
        return {
          id: metaCat?.id || name,
          name,
          spent,
          count: incomeCounts.get(name) || 0,
          color: metaCat?.color || null,
          icon: metaCat?.icon || null,
          sharePercent:
            currentSummary.income > 0
              ? Math.round((spent / currentSummary.income) * 100)
              : 0,
        };
      })
      .sort((a, b) => b.spent - a.spent);

    const activeExpenseMonths = monthlyTrajectory.filter((m) => m.expense > 0);
    const avgMonthlySpend =
      activeExpenseMonths.length > 0
        ? activeExpenseMonths.reduce((s, m) => s + m.expense, 0) / activeExpenseMonths.length
        : currentSummary.expense;
    const emergencyRunwayMonths =
      avgMonthlySpend > 0
        ? Math.round((liquidAssets / avgMonthlySpend) * 10) / 10
        : null;

    let runningWorth = netWorth;
    const netWorthHistory = monthlyTrajectory
      .slice()
      .reverse()
      .map((m) => {
        const point = {
          monthKey: m.monthKey,
          label: m.label,
          netWorth: Math.round(runningWorth * 100) / 100,
        };
        runningWorth -= m.net;
        return point;
      })
      .reverse();

    return {
      period,
      salaryCycle: bounds.isSalaryCycle
        ? {
            salaryAmount: bounds.salaryAmount,
            payday: bounds.payday,
            lastSalaryDate: bounds.lastSalaryDate,
            nextSalaryDate: bounds.nextSalaryDate,
            daysRemaining,
            daysElapsed,
            totalCycleDays,
          }
        : null,
      summary: {
        ...currentSummary,
        savingsRate,
        availableBalance,
        totalAssets,
        liquidAssets,
        investmentAssets,
        totalLiabilities,
        netWorth,
        emergencyRunwayMonths,
        receivables,
        payables,
        trueNetWorth,
        openingBalanceTotal: totalOpeningBalance,
        deltas: {
          balance: this.percentDelta(currentSummary.balance, previousSummary.balance),
          income: this.percentDelta(currentSummary.income, previousSummary.income),
          expense: this.percentDelta(currentSummary.expense, previousSummary.expense),
        },
      },
      spendingPace: {
        spendingCap,
        hasConfiguredBudgets: configuredBudgetTotal > 0,
        spent: currentSummary.expense,
        remaining: remainingBudget,
        daysElapsed,
        daysRemaining,
        dailyAllowance,
        avgDailySpend,
        projectedMonthSpend,
        utilizationPercent,
        isSalaryCycle: bounds.isSalaryCycle,
      },
      dailyTrend,
      dayOfWeekProfile,
      calendarHeatmap,
      tagBreakdown,
      wallets,
      categoryBreakdown,
      incomeBreakdown,
      budgetHistory,
      splitsSummary,
      periodDrivers,
      monthlyTrajectory,
      netWorthHistory,
      detectedSubscriptions,
      triageSummary,
      weeklyDigest: this.computeWeeklyDigest(allTransactions),
      merchantIntelligence: {
        topMerchants,
        microSpendSummary,
      },
    };
  }
}

