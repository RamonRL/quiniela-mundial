import { requireUser } from "@/lib/auth/guards";
import { openSeasons } from "@/lib/v2/pools";
import { CreateFlow } from "./create-flow";

export const metadata = { title: "Crear una quiniela", robots: { index: false } };

export default async function NewPoolPage() {
  const [, seasons] = await Promise.all([requireUser(), openSeasons()]);
  return <CreateFlow seasons={seasons} />;
}
