import {
  readTradeInput,
  type TradeContext,
  tradeResponse,
} from "@/lib/trade-api";
import { getTradeDetail, recordTradeCheck } from "@/lib/trade-flow";
import { tradeCheckSchema } from "@/lib/validation/trade";

export async function GET(_request: Request, context: TradeContext) {
  return tradeResponse(context, getTradeDetail);
}

export async function POST(request: Request, context: TradeContext) {
  const input = await readTradeInput(request, tradeCheckSchema);
  if (!input.ok) return input.response;
  return tradeResponse(context, (tradeId, userId) =>
    recordTradeCheck(tradeId, userId, input.data),
  );
}
