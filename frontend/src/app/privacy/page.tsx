import { InfoPage } from "@/components/InfoPage";
export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy Policy"
      sections={[
        { heading: "Location Consent", body: "Browser geolocation is requested strictly with your consent for Near Me, TimeFit, and Meet Halfway features." },
        { heading: "Contact Privacy in Find My Deal", body: "Customer contact details remain private and hidden from merchants until you explicitly accept an offer." },
        { heading: "Confidential Negotiation Limits", body: "Your private maximum limit and merchant minimum limits in AI Negotiator are never exposed to the other party." },
      ]}
    />
  );
}
