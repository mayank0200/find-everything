"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function CheckoutPage() {
  const params = useParams();
  const bookingId = String(params.bookingId || "");
  const { showToast } = useApp();
  const [booking, setBooking] = useState<any>(null);
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [paying, setPaying] = useState(false);

  const load = () => {
    apiFetch<any>(`/bookings/${bookingId}`)
      .then(setBooking)
      .catch((e) => showToast(e.message));
  };

  useEffect(() => {
    load();
  }, [bookingId]);

  const handleSandboxPay = async () => {
    if (!booking) return;
    setPaying(true);
    try {
      const ord =
        orderInfo ||
        (await apiFetch<any>(`/payments/create-order?booking_id=${booking.id}`, {
          method: "POST",
        }));
      setOrderInfo(ord);

      const res = await apiFetch<any>("/payments/verify", {
        method: "POST",
        body: JSON.stringify({
          booking_id: booking.id,
          provider_order_id: ord.order_id,
          provider_payment_id: `pay_sandbox_${Date.now()}`,
          provider_signature: "sandbox_verified_sig",
        }),
      });
      setBooking(res.booking);
      showToast("Sandbox payment completed! Booking confirmed.");
    } catch (e: any) {
      showToast(e.message);
    } finally {
      setPaying(false);
    }
  };

  if (!booking) {
    return <div className="max-w-2xl mx-auto px-4 py-16 text-center text-sm text-ink-muted">Loading checkout...</div>;
  }

  const isConfirmed = booking.status === "confirmed";

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-6 p-4 rounded-2xl bg-brand-soft border border-brand-border flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-brand shrink-0 mt-0.5" />
        <div className="text-xs text-ink">
          <strong className="text-brand">EXPLICIT SANDBOX CHECKOUT:</strong> Razorpay live credentials are not configured in this local environment. Completing this checkout simulates payment verification safely with <strong>zero real money charged</strong>.
        </div>
      </div>

      <div className="bg-white rounded-[24px] border border-surface-border shadow-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4">
          <div>
            <div className="text-xs font-bold uppercase text-ink-muted">Booking Reference</div>
            <h1 className="text-2xl font-extrabold text-ink">{booking.booking_ref}</h1>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase ${
              isConfirmed ? "bg-green-50 text-success" : "bg-brand-soft text-brand"
            }`}
          >
            {isConfirmed && <CheckCircle2 className="w-4 h-4" />}
            {booking.status}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <img
            src={booking.listing_image || "/images/placeholder-jaipur.svg"}
            alt={booking.listing_title}
            className="w-24 h-20 rounded-2xl object-cover border border-surface-border"
          />
          <div>
            <div className="font-extrabold text-lg text-ink">{booking.listing_title}</div>
            <div className="text-xs text-ink-muted">{booking.listing_area}</div>
            <div className="text-xs font-semibold text-ink mt-1">
              Date: {booking.booking_date}
              {booking.checkout_date ? ` → ${booking.checkout_date}` : ""}
              {booking.time_slot ? ` · ${booking.time_slot}` : ""} · {booking.guests} guests
            </div>
          </div>
        </div>

        <div className="bg-surface-subtle rounded-2xl p-4 space-y-2 text-sm border border-surface-border">
          <div className="flex justify-between">
            <span className="text-ink-muted">Base Amount</span>
            <span className="font-semibold">{formatINR(booking.base_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Estimated Taxes (5%)</span>
            <span className="font-semibold">{formatINR(booking.taxes_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Platform Service Fee</span>
            <span className="font-semibold">{formatINR(booking.service_fee)}</span>
          </div>
          {booking.discount_amount > 0 && (
            <div className="flex justify-between text-success font-bold">
              <span>Coupon Discount ({booking.coupon_code})</span>
              <span>-{formatINR(booking.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-surface-border text-base font-extrabold">
            <span>Total</span>
            <span className="text-brand">{formatINR(booking.total_amount)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 no-print">
          {!isConfirmed ? (
            <button
              onClick={handleSandboxPay}
              disabled={paying}
              className="flex-1 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition disabled:opacity-60"
            >
              {paying ? "Processing Sandbox Payment..." : `Simulate Pay ${formatINR(booking.total_amount)} (Sandbox)`}
            </button>
          ) : (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-white font-bold text-sm"
            >
              <Printer className="w-4 h-4" /> Print Digital Receipt
            </button>
          )}
          <Link
            href="/dashboard?tab=bookings"
            className="px-6 py-3 rounded-full border border-surface-border font-bold text-sm hover:border-brand transition"
          >
            My Bookings
          </Link>
        </div>

        {isConfirmed && (
          <div className="flex items-center gap-2 text-xs text-success font-semibold">
            <ShieldCheck className="w-4 h-4" /> Digital receipt generated · Simulated sandbox transaction verified.
          </div>
        )}
      </div>
    </div>
  );
}
