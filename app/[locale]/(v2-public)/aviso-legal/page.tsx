import { LegalPage, legalMetadata } from "@/components/v2/legal-page";
import { LEGAL_NOTICE } from "@/lib/v2/legal-content";

export const revalidate = 86400;
export const metadata = legalMetadata(LEGAL_NOTICE);

export default function Page() {
  return <LegalPage doc={LEGAL_NOTICE} />;
}
