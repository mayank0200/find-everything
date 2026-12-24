import { InfoPage } from "@/components/InfoPage";
export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Get In Touch"
      title="Contact Find Everything"
      sections={[
        { heading: "Jaipur Launch Office", body: "C-Scheme, Jaipur, Rajasthan, India (Demonstration contact details — replace with live support desk in production)." },
        { heading: "Merchant Partnerships", body: "Interested in onboarding your Jaipur venue? Start the 9-step Business Registration Wizard from List Your Business." },
      ]}
    />
  );
}
