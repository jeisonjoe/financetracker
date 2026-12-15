import { ValidationError, NotFoundError } from "../domain/errors.js";

const VALID_MATCH_TYPES = new Set(["contains", "regex", "exact", "starts_with"]);

/**
 * Application service for user-configurable merchant auto-categorization rules.
 */
export class RuleService {
  constructor(merchantRuleRepo) {
    this.merchantRuleRepo = merchantRuleRepo;
  }

  async list(userId) {
    const rules = await this.merchantRuleRepo.findAllForUser(userId);
    return rules.map((r) => r.toJSON());
  }

  async create(userId, body) {
    if (!body?.pattern || !String(body.pattern).trim()) {
      throw new ValidationError("Matching pattern is required");
    }
    if (!body?.category || !String(body.category).trim()) {
      throw new ValidationError("Category is required");
    }

    const rawMatchType = String(body.match_type ?? body.matchType ?? "contains").trim().toLowerCase();
    const matchType = VALID_MATCH_TYPES.has(rawMatchType) ? rawMatchType : "contains";
    const priority = Number.isFinite(Number(body.priority)) ? Math.round(Number(body.priority)) : 10;

    if (matchType === "regex") {
      try {
        new RegExp(String(body.pattern).trim(), "i");
      } catch {
        throw new ValidationError("Invalid regular expression pattern");
      }
    }

    const created = await this.merchantRuleRepo.create(userId, {
      pattern: String(body.pattern).trim(),
      matchType,
      priority,
      category: String(body.category).trim(),
      subcategory: body.subcategory ? String(body.subcategory).trim() : null,
      payee: body.payee ? String(body.payee).trim() : null,
      defaultNote: body.default_note ?? body.defaultNote ?? null,
      tags: Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim().replace(/^#/, "")).filter(Boolean)
        : [],
      isActive: body.is_active ?? body.isActive ?? true,
    });

    return created.toJSON();
  }

  async update(id, userId, body) {
    if (!id) throw new ValidationError("Rule ID is required");
    const updated = await this.merchantRuleRepo.update(id, userId, body);
    return updated.toJSON();
  }

  async remove(id, userId) {
    if (!id) throw new ValidationError("Rule ID is required");
    return this.merchantRuleRepo.delete(id, userId);
  }
}
