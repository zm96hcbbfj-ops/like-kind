"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PropertyForm } from "@/components/PropertyForm";

export default function NewPropertyPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/inventory"
          className="text-sm font-semibold text-[var(--accent)]"
        >
          ← Back to valuations
        </Link>
        <h1 className="brand-mark mt-3 text-4xl">Add valuation</h1>
        <p className="mt-2 text-[var(--muted)]">
          Capture a broker opinion of value or appraisal so it can enter future
          1031 screens.
        </p>
      </div>
      <div className="panel rounded-2xl p-5 md:p-6">
        <PropertyForm
          submitLabel="Save valuation"
          onSubmit={async (payload) => {
            const res = await fetch("/api/properties", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Save failed");
            router.push("/inventory");
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
