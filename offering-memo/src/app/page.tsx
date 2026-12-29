import { getVisitor } from "@/lib/auth";
import { listing } from "@/lib/listing";
import SignIn from "@/components/SignIn";
import Memo from "@/components/Memo";

export default async function Home() {
  const v = await getVisitor();
  if (!v) {
    const { broker, privacyNotice, isExample } = listing;
    return <SignIn broker={broker.name} company={broker.company} privacy={privacyNotice} isExample={isExample} />;
  }
  return <Memo listing={listing} visitor={{ name: v.name, email: v.email, phone: v.phone }} />;
}
