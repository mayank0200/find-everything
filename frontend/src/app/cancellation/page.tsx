import { InfoPage } from "@/components/InfoPage";
export default function CancellationPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Cancellation & Refund Policy"
      sections={[
        { heading: "Sandbox Bookings", body: "You may cancel pending or confirmed sandbox bookings anytime from Customer Dashboard → My Bookings. Slot availability is automatically released." },
        { heading: "Refund Requests", body: "Refund requests submitted in sandbox mode appear inside the Admin Dashboard for review simulation." },
      ]}
    />
  );
}
