import { redirect } from "next/navigation";
import { getToken } from "@/lib/api";

export default async function RootPage() {
  const token = await getToken();
  redirect(token ? "/dashboard" : "/login");
}