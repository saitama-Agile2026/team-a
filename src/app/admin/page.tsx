import { redirect } from "next/navigation";

// 管理者メニューの入口。いまはユーザー管理だけなので、そこへ移動する
export default function AdminPage() {
  redirect("/admin/users");
}
