import { exigirGestor } from "@/lib/papel";

export default async function EquipeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await exigirGestor();
  return <>{children}</>;
}