import { InfoPage } from "@/components/InfoPage";
export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms & Conditions"
      sections={[
        { heading: "Demonstration Data", body: "Listings tagged 'Demo' are illustrative examples for platform testing. Always confirm live prices, timings, and availability directly with businesses." },
        { heading: "External Partner Links", body: "Comparisons linking to external sites (BookMyShow, Swiggy, Zomato, MakeMyTrip, Agoda, Amazon, Flipkart) open official platforms directly without restricted scraping." },
      ]}
    />
  );
}
