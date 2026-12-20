import { z } from "zod";

// 管理者APIの入力検証（フロント・サーバー共通で使える純粋な関数だけを置く）

const MAX_INT4 = 2147483647;

/** URLのIDを数値にする。正の整数（int4の範囲内）以外は null */
export function parseId(value: string): number | null {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id) || id > MAX_INT4) {
    return null;
  }
  return id;
}

/** アカウントの無効化・再有効化。`isActive` は boolean だけ受け付ける */
export const setUserActiveSchema = z.object({
  isActive: z.boolean({ error: "isActiveはtrueかfalseで指定してください" }),
});
