"use server";

import { signOut } from "@/auth";
import { clearPreAuthCookie } from "@/lib/auth/preauth-cookie";

export async function logoutAction() {
  // ログインの途中状態（2段階認証待ち）が残っていても一緒に消す
  await clearPreAuthCookie();
  await signOut({ redirectTo: "/login" });
}
