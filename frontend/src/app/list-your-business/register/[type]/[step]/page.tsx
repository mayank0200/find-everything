import { notFound } from "next/navigation";
import { PartnerStepClient, type StepSlug } from "@/components/PartnerStepClient";
import type { PartnerFlowType } from "@/lib/partnerDraft";

const ALLOWED_TYPES: PartnerFlowType[] = ["cafe", "restaurant", "hotel", "shop"];
const ALLOWED_STEPS: StepSlug[] = ["owner", "business", "location", "offerings", "photos", "review"];

export default async function PartnerStepRoutePage({
  params,
}: {
  params: Promise<{ type: string; step: string }>;
}) {
  const { type, step } = await params;
  if (!ALLOWED_TYPES.includes(type as PartnerFlowType) || !ALLOWED_STEPS.includes(step as StepSlug)) {
    notFound();
  }
  return <PartnerStepClient partnerType={type as PartnerFlowType} stepSlug={step as StepSlug} />;
}
