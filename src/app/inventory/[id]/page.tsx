"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PropertyForm } from "@/components/PropertyForm";
import type { Property } from "@/lib/types";

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/properties/${params.id}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Not found");
        return;
      }
      setProperty(data.property);
    })();
  }, [params.id]);

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-[var(--bad)]">{error}</p>
        <Link href="/inventory" className="text-sm font-semibold text-[var(--accent)]">
          ← Back
        </Link>
      </div>
    );
  }

  if (!property) {
    return <p className="text-sm text-[var(--muted)]">Loading valuation…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/inventory"
          className="text-sm font-semibold text-[var(--accent)]"
        >
          ← Back to valuations
        </Link>
        <h1 className="brand-mark mt-3 text-4xl">Edit valuation</h1>
        <p className="mt-2 text-[var(--muted)]">{property.name}</p>
      </div>
      <div className="panel rounded-2xl p-5 md:p-6">
        <PropertyForm
          initial={property}
          submitLabel="Update valuation"
          onSubmit={async (payload) => {
            const res = await fetch(`/api/properties/${property.id}`, {
              method: "PUT",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Update failed");
            router.push("/inventory");
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
