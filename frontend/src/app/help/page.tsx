import { InfoPage } from "@/components/InfoPage";
export default function HelpPage() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Help Centre"
      sections={[
        { heading: "Are bookings and payments real?", body: "In this local development environment without Razorpay live keys, all bookings and payments run inside an explicitly labelled Sandbox Checkout with zero real money charged." },
        { heading: "How does Find AI work?", body: "Find AI extracts your intent, budget, area, mood, and people count, searches our Jaipur database using local vector similarity, and generates grounded recommendations — never inventing businesses or prices." },
        { heading: "How do I create an Admin account?", body: "Admin accounts cannot be publicly self-registered. Use database/create_demo_accounts.py locally." },
      ]}
    />
  );
}
