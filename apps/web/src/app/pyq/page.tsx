import { Suspense } from "react";
import { PyqExplorerClient } from "@/components/PyqExplorerClient";

export default function PyqExplorerPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-8 text-center font-mono text-xs text-[#6B7280]">
          Loading PYQ Explorer...
        </div>
      }
    >
      <PyqExplorerClient />
    </Suspense>
  );
}
