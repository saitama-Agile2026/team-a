import {
  readTradeInput,
  type TradeContext,
  tradeResponse,
} from "@/lib/trade-api";
import { listTradeMessages, sendTradeMessage } from "@/lib/trade-flow";
import { tradeMessageSchema } from "@/lib/validation/trade";

export async function GET(_request: Request, context: TradeContext) {
  return tradeResponse(context, listTradeMessages);
}

export async function POST(request: Request, context: TradeContext) {
  const input = await readTradeInput(request, tradeMessageSchema);
  if (!input.ok) return input.response;
  return tradeResponse(
    context,
    (tradeId, userId) => sendTradeMessage(tradeId, userId, input.data.body),
    201,
  );
}
