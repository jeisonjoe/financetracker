import { ValidationError } from "../domain/errors.js";
import { MerchantRuleService } from "./MerchantRuleService.js";

const roundMoney = (val) => Math.round(Number(val) * 100) / 100;

/**
 * Application service for transaction CRUD and bulk import operations.
 */
export class TransactionService {
  constructor(transactionRepo, merchantRuleRepo = null) {
    this.transactionRepo = transactionRepo;
    this.merchantRuleRepo = merchantRuleRepo;
  }

  normalizePayload(body, customRules = []) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError("Amount must be greater than zero");
    }

    const type =
      body.type === "income" || body.type === "transfer" ? body.type : "expense";
    const createdAt = body.created_at
      ? new Date(body.created_at)
      : new Date();
    if (Number.isNaN(createdAt.getTime())) {
      throw new ValidationError("Invalid transaction date");
    }

    const rawMeta = body.transaction || {};
    const walletName =
      typeof rawMeta.wallet === "string"
        ? rawMeta.wallet
        : rawMeta.wallet?.name || body.wallet || "Cash";

    if (type === "transfer") {
      const toWalletName =
        typeof rawMeta.to_wallet === "string"
          ? rawMeta.to_wallet
          : rawMeta.to_wallet?.name || body.to_wallet || "";
      if (!toWalletName || !String(toWalletName).trim()) {
        throw new ValidationError("Destination wallet is required for transfers");
      }
      if (String(toWalletName).trim() === String(walletName).trim()) {
        throw new ValidationError("Source and destination wallets must be different");
      }

      const defaultLabel = `${walletName} → ${toWalletName}`;
      const note = rawMeta.note ?? body.note ?? "";
      const transaction = {
        ...rawMeta,
        note: note || defaultLabel,
        payee: rawMeta.payee ?? body.payee ?? defaultLabel,
        time: rawMeta.time ?? body.time ?? "",
        category: { key: "Transfer", name: "Transfer" },
        wallet: { key: walletName, name: walletName },
        to_wallet: { key: toWalletName, name: toWalletName },
      };

      return {
        type: "transfer",
        amount: roundMoney(amount),
        created_at: createdAt.toISOString(),
        transaction,
      };
    }

    const rawNote = rawMeta.note ?? body.note ?? "";
    const rawPayee = rawMeta.payee ?? body.payee ?? rawNote;
    const cleaned = MerchantRuleService.cleanNarration(rawPayee || rawNote, type);

    const explicitCategory =
      typeof rawMeta.category === "string"
        ? rawMeta.category
        : rawMeta.category?.name || body.category || "";
    const shouldApplyRules =
      customRules.length > 0 &&
      (!explicitCategory || explicitCategory === "Uncategorized");

    const ruleMatch = shouldApplyRules
      ? MerchantRuleService.categorizeTransaction(
          { rawNarration: rawNote, payee: rawPayee, note: rawNote, type, amount },
          { customRules }
        )
      : null;

    const hasExplicitIsSplit =
      rawMeta.is_split !== undefined || body.is_split !== undefined;
    const isSplit = hasExplicitIsSplit
      ? Boolean(rawMeta.is_split ?? body.is_split)
      : Boolean(cleaned.isSplit);
    const splitPerson = isSplit
      ? rawMeta.split_person ?? body.split_person ?? cleaned.splitPerson ?? null
      : null;
    const splitType = isSplit
      ? rawMeta.split_type ??
        body.split_type ??
        cleaned.splitType ??
        (type === "income" ? "settlement" : "lent")
      : null;
    const settled = Boolean(rawMeta.settled ?? body.settled ?? false);
    const isReversal = Boolean(rawMeta.is_reversal ?? body.is_reversal ?? cleaned.isReversal);
    const reversalRef = rawMeta.reversal_ref ?? body.reversal_ref ?? cleaned.reference ?? "";
    const isSalary = Boolean(rawMeta.is_salary ?? body.is_salary ?? cleaned.isSalary);

    // Tags
    const rawTags = rawMeta.tags ?? body.tags ?? [];
    const baseTags = Array.isArray(rawTags)
      ? rawTags.map((t) => String(t).trim().replace(/^#/, "")).filter(Boolean)
      : typeof rawTags === "string"
      ? rawTags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean)
      : [];
    const ruleTags = Array.isArray(ruleMatch?.tags) ? ruleMatch.tags : [];
    const tags = Array.from(new Set([...baseTags, ...ruleTags]));

    // Multi-category splits
    const rawSplits = rawMeta.splits ?? body.splits ?? [];
    let splits = [];
    if (Array.isArray(rawSplits) && rawSplits.length > 0) {
      splits = rawSplits
        .map((s) => {
          const splitAmount = roundMoney(Number(s.amount) || 0);
          const splitCatName =
            typeof s.category === "string"
              ? s.category
              : s.category?.name || "Uncategorized";
          const splitSubName =
            typeof s.subcategory === "string"
              ? s.subcategory
              : s.subcategory?.name || null;
          return {
            category: { key: splitCatName, name: splitCatName },
            ...(splitSubName
              ? { subcategory: { key: splitSubName, name: splitSubName } }
              : {}),
            amount: splitAmount,
            note: s.note ? String(s.note).trim() : "",
          };
        })
        .filter((s) => s.amount > 0);

      if (splits.length > 0) {
        const splitSum = roundMoney(splits.reduce((sum, s) => sum + s.amount, 0));
        if (Math.abs(splitSum - roundMoney(amount)) > 0.02) {
          throw new ValidationError(
            `Sum of splits (${splitSum}) does not match total amount (${roundMoney(amount)})`
          );
        }
      }
    }

    const isAdjustment = Boolean(rawMeta.is_adjustment ?? body.is_adjustment ?? false);
    const excludeFromTotals = Boolean(
      rawMeta.exclude_from_totals ?? body.exclude_from_totals ?? false
    );
    const recurringId = rawMeta.recurring_id ?? body.recurring_id ?? null;

    const rawReceipt = rawMeta.receipt ?? body.receipt ?? null;
    let receipt = null;
    if (rawReceipt && typeof rawReceipt === "object" && rawReceipt.dataUrl) {
      const dataUrl = String(rawReceipt.dataUrl);
      if (dataUrl.length > 2_500_000) {
        throw new ValidationError("Receipt attachment exceeds 1.8 MB limit");
      }
      receipt = {
        name: String(rawReceipt.name || "receipt").slice(0, 120),
        type: String(rawReceipt.type || "image/png").slice(0, 60),
        dataUrl,
      };
    }

    const categoryName =
      explicitCategory && explicitCategory !== "Uncategorized"
        ? explicitCategory
        : ruleMatch?.matchedRule
        ? ruleMatch.category
        : isReversal
        ? "Refund / Reversal"
        : isSalary
        ? "Salary"
        : "Uncategorized";

    const rawSubcategory = rawMeta.subcategory ?? body.subcategory ?? ruleMatch?.subcategory ?? null;
    const subcategoryName =
      typeof rawSubcategory === "string"
        ? rawSubcategory
        : rawSubcategory?.name || null;

    const resolvedPayee = ruleMatch?.matchedRule && ruleMatch.payee
      ? ruleMatch.payee
      : rawPayee
      ? MerchantRuleService.titleCase(rawPayee)
      : cleaned.payee;

    const transaction = {
      ...rawMeta,
      note: rawNote || (ruleMatch?.matchedRule ? ruleMatch.note : cleaned.note),
      payee: resolvedPayee,
      time: rawMeta.time ?? body.time ?? "",
      category: { key: categoryName, name: categoryName },
      ...(subcategoryName
        ? { subcategory: { key: subcategoryName, name: subcategoryName } }
        : {}),
      wallet: { key: walletName, name: walletName },
      is_split: isSplit,
      split_person: splitPerson ? MerchantRuleService.titleCase(splitPerson) : null,
      split_type: splitType,
      settled,
      is_reversal: isReversal,
      reversal_ref: reversalRef,
      is_salary: isSalary,
      tags,
      splits,
      is_adjustment: isAdjustment,
      exclude_from_totals: excludeFromTotals,
      ...(recurringId ? { recurring_id: String(recurringId) } : {}),
      ...(receipt ? { receipt } : {}),
    };

    return {
      type: isReversal || isSalary ? "income" : type,
      amount: roundMoney(amount),
      created_at: createdAt.toISOString(),
      transaction,
    };
  }

  async list(userId, options) {
    const result = await this.transactionRepo.findByUser(userId, options);
    return {
      items: result.items.map((item) => item.toJSON()),
      total: result.total,
      hasMore: result.hasMore,
    };
  }

  async create(userId, body) {
    let customRules = [];
    if (this.merchantRuleRepo) {
      try {
        const rules = await this.merchantRuleRepo.findAllForUser(userId);
        customRules = rules.map((r) => (typeof r.toJSON === "function" ? r.toJSON() : r));
      } catch {
        customRules = [];
      }
    }
    const normalized = this.normalizePayload(body, customRules);
    const created = await this.transactionRepo.create(userId, normalized);
    return created.toJSON();
  }

  async update(id, userId, body) {
    if (!id) throw new ValidationError("Transaction ID is required");
    const normalized = this.normalizePayload(body);
    const updated = await this.transactionRepo.update(id, userId, normalized);
    return updated.toJSON();
  }

  async remove(id, userId) {
    if (!id) throw new ValidationError("Transaction ID is required");
    return this.transactionRepo.delete(id, userId);
  }

  async bulkImport(userId, transactions) {
    if (!Array.isArray(transactions) || transactions.length === 0) {
      throw new ValidationError("No transactions provided for import");
    }
    return this.transactionRepo.bulkUpsertByExternalId(userId, transactions);
  }

  async bulkAction(userId, { action, ids = [], patch = {} } = {}) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new ValidationError("No transaction IDs selected");
    }
    const uniqueIds = Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean)));

    if (action === "delete") {
      let deleted = 0;
      for (const id of uniqueIds) {
        await this.transactionRepo.delete(id, userId);
        deleted += 1;
      }
      return { action: "delete", count: deleted };
    }

    if (action === "update") {
      const idSet = new Set(uniqueIds);
      const all = await this.transactionRepo.findInDateRange(userId, null, null, null);
      const targets = (all || []).filter((tx) => idSet.has(String(tx.id)));
      let updated = 0;

      for (const existing of targets) {
        const meta = existing.meta || existing.transaction || {};
        const nextType =
          patch.type === "transfer" || patch.type === "income" || patch.type === "expense"
            ? patch.type
            : existing.type;
        const nextCategory =
          nextType === "transfer" && !patch.category
            ? "Transfer"
            : patch.category
            ? String(patch.category).trim()
            : null;
        const hasSubcategoryPatch = patch.subcategory !== undefined;
        const nextSubcategory =
          nextType === "transfer"
            ? null
            : hasSubcategoryPatch && patch.subcategory
            ? String(patch.subcategory).trim()
            : null;

        const addTags = Array.isArray(patch.addTags)
          ? patch.addTags.map((t) => String(t).trim().replace(/^#/, "")).filter(Boolean)
          : [];
        const existingTags = Array.isArray(meta.tags) ? meta.tags : [];
        const mergedTags =
          addTags.length > 0
            ? Array.from(new Set([...existingTags, ...addTags]))
            : existingTags;

        const nextMeta = {
          ...meta,
          ...(nextCategory ? { category: { key: nextCategory, name: nextCategory } } : {}),
          ...(hasSubcategoryPatch || nextType === "transfer"
            ? nextSubcategory
              ? { subcategory: { key: nextSubcategory, name: nextSubcategory } }
              : { subcategory: null }
            : {}),
          ...(addTags.length > 0 ? { tags: mergedTags } : {}),
          ...(patch.settled !== undefined ? { settled: Boolean(patch.settled) } : {}),
          ...(patch.is_reimbursable !== undefined
            ? { is_reimbursable: Boolean(patch.is_reimbursable) }
            : {}),
          ...(patch.exclude_from_totals !== undefined
            ? { exclude_from_totals: Boolean(patch.exclude_from_totals) }
            : {}),
          ...(patch.is_split !== undefined ? { is_split: Boolean(patch.is_split) } : {}),
          ...(patch.split_person !== undefined
            ? {
                split_person: patch.split_person
                  ? MerchantRuleService.titleCase(String(patch.split_person).trim())
                  : null,
              }
            : {}),
          ...(patch.split_type !== undefined
            ? { split_type: String(patch.split_type).trim() || "lent" }
            : {}),
          ...(patch.to_wallet
            ? { to_wallet: { key: String(patch.to_wallet), name: String(patch.to_wallet) } }
            : {}),
        };

        await this.transactionRepo.update(existing.id, userId, {
          type: nextType,
          amount: existing.amount,
          created_at: existing.createdAt,
          transaction: nextMeta,
        });
        updated += 1;
      }
      return { action: "update", count: updated };
    }

    throw new ValidationError("Unsupported bulk action");
  }

  async getExistingExternalIds(userId) {
    const all = await this.transactionRepo.findInDateRange(userId, null, null, null);
    const ids = new Set();
    for (const tx of all || []) {
      const extId = tx.transaction?.external_id;
      if (extId) ids.add(String(extId));
    }
    return ids;
  }
}

