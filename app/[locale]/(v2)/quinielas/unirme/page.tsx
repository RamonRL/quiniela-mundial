import { requireUser } from "@/lib/auth/guards";
import { JoinFlow } from "./join-flow";

export const metadata = { title: "Unirme a una quiniela", robots: { index: false } };

export default async function JoinPoolPage() {
  await requireUser();
  return <JoinFlow />;
}
