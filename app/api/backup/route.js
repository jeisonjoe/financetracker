import { NextResponse } from "next/server";
import { ApiController } from "@/app/server/http/ApiController";
import { ValidationError } from "@/app/server/domain/errors";

export async function GET() {
  return ApiController.handle(async ({ services, user }) => {
    const [wallets, categories, rules, planning, txList] = await Promise.all([
      services.walletService.list(user.id),
      services.categoryService.list(user.id),
      services.ruleService.list(user.id),
      services.planningService.getOverview(user.id),
      services.transactionService.list(user.id, { page: 0, pageSize: 5000 }),
    ]);

    return NextResponse.json({
      version: 1,
      exportedAt: new Date().toISOString(),
      currency: user.currency || "INR",
      wallets,
      categories,
      rules,
      plan: planning.plan,
      goals: planning.goals,
      recurring: planning.recurring,
      transactions: txList.items || [],
    });
  });
}

export async function POST(req) {
  return ApiController.handle(async ({ services, user }) => {
    const body = await req.json();
    if (!body || typeof body !== "object") {
      throw new ValidationError("Invalid backup JSON payload");
    }

    let restoredTransactions = 0;
    if (Array.isArray(body.transactions) && body.transactions.length > 0) {
      const normalized = body.transactions.map((t) => ({
        type: t.type || "expense",
        amount: Number(t.amount) || 0,
        created_at: t.created_at || new Date().toISOString(),
        transaction: t.transaction || {
          note: t.note || "",
          payee: t.payee || "",
          category: { key: t.category || "Uncategorized", name: t.category || "Uncategorized" },
          wallet: { key: t.wallet || "Cash", name: t.wallet || "Cash" },
          tags: Array.isArray(t.tags) ? t.tags : [],
          external_id: t.external_id || `backup-${t.id || Math.random().toString(36).slice(2)}`,
        },
      }));
      const res = await services.transactionService.bulkImport(user.id, normalized);
      restoredTransactions = res.insertedCount ?? res.count ?? normalized.length;
    }

    return NextResponse.json({
      success: true,
      restoredTransactions,
    });
  });
}
