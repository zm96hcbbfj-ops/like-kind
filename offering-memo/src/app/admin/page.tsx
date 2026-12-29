import { adminPassword, isAdmin } from "@/lib/auth";
import { rankedLeads } from "@/lib/leads";
import { listing } from "@/lib/listing";
import Admin, { AdminLogin } from "@/components/Admin";

export const metadata = { title: "Admin | Offering Memorandum" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  if (!(await isAdmin())) return <AdminLogin configured={!!adminPassword()} company={listing.broker.company} />;
  const all = (await searchParams).scope === "all";
  return <Admin leads={await rankedLeads(all ? null : listing.id)} all={all} name={listing.property.name} />;
}
