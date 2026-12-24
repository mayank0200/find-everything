"use client";

import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";

export default function CostCalculatorPage() {
  const [basePrice, setBasePrice] = useState(500);
  const [people, setPeople] = useState(2);
  const [distanceKm, setDistanceKm] = useState(6);
  const [mode, setMode] = useState("auto");
  const [taxPct, setTaxPct] = useState(5);
  const [serviceFee, setServiceFee] = useState(29);
  const [discount, setDiscount] = useState(100);
  const [includeReturn, setIncludeReturn] = useState(true);
  const [result, setResult] = useState<any>(null);

  const calc = async () => {
    const res = await apiFetch<any>("/flagship/real-cost", {
      method: "POST",
      body: JSON.stringify({
        base_price: basePrice,
        people,
        distance_km: distanceKm,
        transport_mode: mode,
        tax_percent: taxPct,
        service_charge: serviceFee,
        discount_amount: discount,
        include_return: includeReturn,
      }),
    });
    setResult(res);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Calculator className="w-4 h-4" /> Transparent Pricing
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Real Cost Calculator</h1>
        <p className="text-sm text-ink-muted mt-1">See the true total expense including transport, return journey, taxes, fees & discounts.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Price / Person (₹)</label>
              <input type="number" value={basePrice} onChange={(e) => setBasePrice(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">People</label>
              <input type="number" min={1} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Distance (km)</label>
              <input type="number" value={distanceKm} onChange={(e) => setDistanceKm(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Transport Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm">
                <option value="bike">Rapido Bike</option>
                <option value="auto">Uber Auto</option>
                <option value="cab">Cab (Uber/Ola)</option>
                <option value="transit">Metro / Bus</option>
                <option value="drive">Personal Vehicle</option>
                <option value="walk">Walking</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Tax (%)</label>
              <input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Service Charge (₹)</label>
              <input type="number" value={serviceFee} onChange={(e) => setServiceFee(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Coupon / Discount (₹)</label>
            <input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={includeReturn} onChange={(e) => setIncludeReturn(e.target.checked)} className="accent-[#E31B23]" />
            Include return journey estimate
          </label>
          <button onClick={calc} className="w-full py-3 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red">
            Calculate Real Cost
          </button>
        </div>

        <div className="p-6 rounded-[24px] bg-white border border-surface-border shadow-card flex flex-col justify-center">
          {!result ? (
            <p className="text-sm text-ink-muted text-center">Click Calculate Real Cost to see the full breakdown.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span>Base Subtotal</span><span className="font-bold">{formatINR(result.subtotal)}</span></div>
              <div className="flex justify-between"><span>Taxes</span><span className="font-bold">{formatINR(result.taxes)}</span></div>
              <div className="flex justify-between"><span>Service Fee</span><span className="font-bold">{formatINR(result.service_charge)}</span></div>
              <div className="flex justify-between"><span>Transport ({includeReturn ? "Round-trip" : "1-way"})</span><span className="font-bold">{formatINR(result.transport_total)}</span></div>
              <div className="flex justify-between text-success font-bold"><span>Discount</span><span>-{formatINR(result.discount)}</span></div>
              <div className="pt-3 border-t border-surface-border flex justify-between text-xl font-extrabold">
                <span>Total Estimated</span>
                <span className="text-brand">{formatINR(result.total_estimated_cost)}</span>
              </div>
              <div className="text-xs text-ink-muted text-right">~{formatINR(result.per_person_cost)} per person</div>
              <p className="text-[11px] text-ink-muted pt-2">{result.note}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
