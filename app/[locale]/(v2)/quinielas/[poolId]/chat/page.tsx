import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { ChatThread } from "./chat-thread";

export const metadata = { title: "Chat", robots: { index: false } };

export default async function ChatPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  if (!data) notFound();
  return (
    <div className="grid gap-3">
      <Link href={`/quinielas/${data.pool.id}`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">
        ← {data.pool.name}
      </Link>
      <h1 className="text-2xl font-black">Chat</h1>
      <ChatThread poolId={data.pool.id} canModerate={data.role !== "member"} />
    </div>
  );
}
