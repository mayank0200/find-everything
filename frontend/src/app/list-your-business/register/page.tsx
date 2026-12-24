import Link from "next/link";
import { ArrowUpRight, Building2, Coffee, Store, UtensilsCrossed } from "lucide-react";
import { InteractiveDotGrid } from "@/components/InteractiveDotGrid";

export default function PartnerRegisterChooserPage() {
  const items = [
    { type: "cafe", title: "Cafe & Bakery", desc: "Menu builder, rooftop/WiFi tags & table bookings", icon: Coffee },
    { type: "restaurant", title: "Restaurant & Dining", desc: "Family, fine dining, veg/non-veg & orders", icon: UtensilsCrossed },
    { type: "hotel", title: "Hotel, Resort & Villa", desc: "Room tariffs, check-in/out & pool villas", icon: Building2 },
    { type: "shop", title: "Small Shop & Service", desc: "2-min express listing, no GST needed", icon: Store },
  ];
  return (
    <div className="relative min-h-[80vh] bg-transparent">
      <InteractiveDotGrid />
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-14 space-y-8">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs font-bold text-brand uppercase tracking-widest">Partner Onboarding</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink">Choose Your Registration Flow</h1>
          <p className="text-sm text-ink-muted">Select your business type for a tailored setup experience.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <Link
                key={it.type}
                href={`/list-your-business/register/${it.type}`}
                className="group p-6 rounded-[24px] bg-white border border-surface-border hover:border-brand shadow-card transition flex flex-col justify-between min-h-[170px]"
              >
                <div className="flex justify-between items-start">
                  <span className="w-11 h-11 rounded-2xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white flex items-center justify-center transition">
                    <Icon className="w-5 h-5" />
                  </span>
                  <ArrowUpRight className="w-5 h-5 text-ink-muted group-hover:text-brand" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-ink group-hover:text-brand">{it.title}</h2>
                  <p className="text-xs text-ink-muted mt-1">{it.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
