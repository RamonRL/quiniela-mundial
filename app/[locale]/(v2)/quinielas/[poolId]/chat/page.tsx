import { PageHeader } from "@/components/shell/page-header";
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
    <div className="grid gap-5">
      <PageHeader eyebrow={data.pool.name} title="Chat" description="El vestidor de tu quiniela." />
      <ChatThread poolId={data.pool.id} canModerate={data.role !== "member"} />
    </div>
  );
}
