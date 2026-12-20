import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { authorizeMfa } from "@/lib/auth/mfa-login";

// ログインセッションを発行する Provider は「認証コード（2段階認証）」の1つだけ。
// パスワードの確認は /login の Server Action が行い、成功すると「2段階認証待ち」のトークン
// （src/lib/auth/preauth.ts）を発行する。パスワードだけでセッションを作る Provider は置かない
// （置くと /api/auth/callback/... を直接叩いて2段階認証を飛ばせてしまうため）。
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      id: "totp",
      name: "2段階認証",
      credentials: {
        token: { type: "text" },
        code: { type: "text" },
      },
      async authorize(credentials) {
        const token =
          typeof credentials?.token === "string" ? credentials.token : "";
        const code =
          typeof credentials?.code === "string" ? credentials.code : "";
        if (!token || !code || code.length > 64) return null;
        return authorizeMfa(token, code);
      },
    }),
  ],
});
