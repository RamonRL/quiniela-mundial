import { LegalPage, legalMetadata } from "@/components/v2/legal-page";
import { TERMS } from "@/lib/v2/legal-content";

export const revalidate = 86400;
export const metadata = legalMetadata(TERMS);

export default function Page() {
  return <LegalPage doc={TERMS} />;
}
