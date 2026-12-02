import { LegalPage, legalMetadata } from "@/components/v2/legal-page";
import { PRIVACY } from "@/lib/v2/legal-content";

export const revalidate = 86400;
export const metadata = legalMetadata(PRIVACY);

export default function Page() {
  return <LegalPage doc={PRIVACY} />;
}
