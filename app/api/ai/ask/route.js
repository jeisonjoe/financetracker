import { NextResponse } from "next/server";
import { ApiController } from "@/app/server/http/ApiController";

export async function POST(req) {
  return ApiController.handle(async ({ services, user }) => {
    const body = await req.json();
    const period = body.period || "this_month";
    const question = body.question || "";
    const provider = body.provider;
    const model = body.model;
    const apiKey = body.apiKey || req.headers.get("x-ai-key") || "";

    const [analytics, planning, txList] = await Promise.all([
      services.analyticsService.getDashboardOverview(user.id, period, user.currency || "INR"),
      services.planningService.getOverview(user.id).catch(() => null),
      services.transactionService.list(user.id, { page: 0, pageSize: 50 }),
    ]);

    const result = await services.aiService.answerQuestion({
      question,
      analytics,
      planning,
      transactions: txList.items || [],
      currency: user.currency || "INR",
      provider,
      apiKey,
      model,
    });

    return NextResponse.json(result);
  });
}
