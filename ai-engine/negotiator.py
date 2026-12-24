"""Bounded AI Negotiator — keeps customer max and merchant min strictly confidential."""
from typing import Optional


def compute_bounded_counter_offer(
    merchant_listed_price: int,
    customer_proposed_price: int,
    customer_confidential_max: Optional[int],
    merchant_confidential_min: Optional[int],
) -> dict:
    """
    Computes a fair counter-offer without ever exposing confidential floor/ceiling values.
    Never finalizes a transaction automatically — customer must explicitly accept.
    """
    c_max = customer_confidential_max if customer_confidential_max is not None else customer_proposed_price
    m_min = merchant_confidential_min if merchant_confidential_min is not None else int(merchant_listed_price * 0.85)

    # Ensure sensible bounds
    if customer_proposed_price >= merchant_listed_price:
        return {
            "status": "ready_to_confirm",
            "suggested_price": merchant_listed_price,
            "message": (
                f"Your proposed price of ₹{customer_proposed_price} matches the merchant's listed offer of ₹{merchant_listed_price}. "
                "Please confirm if you would like to accept this deal."
            ),
            "requires_customer_confirmation": True,
        }

    # Check if customer's ceiling overlaps merchant's floor
    if c_max >= m_min:
        low = max(customer_proposed_price, m_min)
        high = min(merchant_listed_price, c_max)
        if low <= high:
            # Find balanced midpoint slightly biased toward quick agreement
            suggested = int(round((low + high) / 2 / 50) * 50)
            suggested = max(m_min, min(c_max, suggested))
            return {
                "status": "counter_offer",
                "suggested_price": suggested,
                "message": (
                    f"AI Negotiator found a mutually feasible middle ground at ₹{suggested}. "
                    "No private price limits were shared. Click Accept only if you approve this price."
                ),
                "requires_customer_confirmation": True,
            }

    # No direct overlap — suggest a respectful gap-closing step without revealing floor
    polite_counter = int(round((merchant_listed_price * 0.92 + customer_proposed_price * 0.08) / 50) * 50)
    return {
        "status": "no_overlap_counter",
        "suggested_price": polite_counter,
        "message": (
            f"The current offer gap couldn't be closed automatically. A realistic next counter-offer to send the merchant is ₹{polite_counter}, "
            "or you can shortlist another offer."
        ),
        "requires_customer_confirmation": True,
    }
