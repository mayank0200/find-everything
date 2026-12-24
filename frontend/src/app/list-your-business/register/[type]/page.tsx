import { notFound, redirect } from "next/navigation";
import type { PartnerFlowType } from "@/lib/partnerDraft";

const ALLOWED: PartnerFlowType[] = ["cafe", "restaurant", "hotel", "shop"];

export default async function PartnerTypeRedirectPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  if (!ALLOWED.includes(type as PartnerFlowType)) {
    notFound();
  }
  redirect(`/list-your-business/register/${type}/owner`);
}
