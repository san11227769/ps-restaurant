import { EmptyState } from "@/components/states/empty-state";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="status-page">
      <EmptyState
        title="We couldn’t find that page."
        description="The page may have moved, or the address may be incorrect."
      >
        <Link className="text-link" href="/">
          Return to PS Aura <span aria-hidden="true">↗</span>
        </Link>
      </EmptyState>
    </main>
  );
}
