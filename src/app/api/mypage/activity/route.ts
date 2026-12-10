import { getCurrentUser } from "@/lib/auth/authz";
import { getProfileActivity } from "@/lib/profile-activity";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user)
      return Response.json({ error: "ログインしてください" }, { status: 401 });
    return Response.json(await getProfileActivity(user.id), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error(
      "[profile-activity] request failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return Response.json(
      { error: "交換活動を取得できませんでした" },
      { status: 500 },
    );
  }
}
