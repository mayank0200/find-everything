import { InfoPage } from "@/components/InfoPage";
export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About Find Everything"
      title="Everything You Need. One Search."
      sections={[
        { heading: "Our Mission", body: "Find Everything is an AI-powered hyperlocal discovery, comparison, recommendation, and booking platform launching in Jaipur, Rajasthan. We combine the clarity of modern search, travel planning, dining discovery, local commerce, and conversational AI." },
        { heading: "Transparency First", body: "Real Jaipur tourist landmarks include verified public heritage details without fabricated reviews. Commercial listings in this local build are clearly labelled as demonstration listings, and checkouts operate in explicit sandbox mode." },
        { heading: "Scope Notice", body: "This version excludes healthcare, hospitals, pharmacies, doctors, ambulances, and veterinary services." },
      ]}
    />
  );
}
