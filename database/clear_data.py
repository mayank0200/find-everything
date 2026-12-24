"""
Find Everything — Clean Raw/Demo Data Script.
Removes ALL listings, deals, coupons, bookings, orders, payments, reviews,
deal requests, trips, AI chats, ads, test businesses, and test users while
keeping core structural taxonomy (roles, 30 categories, Jaipur city & areas,
amenities, platform settings) and the 3 local login accounts so you can
immediately log in and add your own real data.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.app.database import SessionLocal
from backend.app.models import (
    Advertisement,
    AvailabilitySlot,
    AuditLog,
    Booking,
    Business,
    BusinessVerification,
    Conversation,
    Coupon,
    DealRequest,
    Embedding,
    GroupPlan,
    GroupVote,
    Inventory,
    ItineraryItem,
    Listing,
    ListingAmenity,
    ListingImage,
    Menu,
    MenuItem,
    MerchantOffer,
    Message,
    NegotiationMessage,
    NewsletterSubscriber,
    Notification,
    Offer,
    OpeningHour,
    Order,
    OrderItem,
    Payment,
    Product,
    Refund,
    Review,
    Room,
    SavedSearch,
    SearchHistory,
    StockRequest,
    Subscription,
    Trip,
    User,
    Wishlist,
)

KEEP_EMAILS = {
    "customer@findeverything.demo",
    "merchant@findeverything.demo",
    "admin@findeverything.demo",
}


def clear_all_raw_data():
    db = SessionLocal()
    try:
        # Child tables first to respect FK constraints cleanly
        for model in [
            NegotiationMessage,
            MerchantOffer,
            DealRequest,
            GroupVote,
            GroupPlan,
            ItineraryItem,
            Trip,
            Message,
            Conversation,
            SearchHistory,
            SavedSearch,
            Notification,
            Refund,
            Payment,
            OrderItem,
            Order,
            Booking,
            Wishlist,
            Review,
            StockRequest,
            Inventory,
            Product,
            AvailabilitySlot,
            Room,
            MenuItem,
            Menu,
            OpeningHour,
            ListingAmenity,
            ListingImage,
            Embedding,
            Offer,
            Coupon,
            Advertisement,
            Listing,
            Subscription,
            BusinessVerification,
            Business,
            AuditLog,
            NewsletterSubscriber,
        ]:
            count = db.query(model).delete(synchronize_session=False)
            if count:
                print(f"Cleared {count:>4} rows from {model.__tablename__}")

        # Remove synthetic pytest users while preserving local demo login accounts
        test_users = db.query(User).filter(~User.email.in_(KEEP_EMAILS)).all()
        for u in test_users:
            db.delete(u)
        if test_users:
            print(f"Cleared {len(test_users):>4} test user accounts")

        db.commit()
        print("DONE: All raw/demo content removed. Structural taxonomy & login accounts preserved.")
        print(f"Remaining Listings: {db.query(Listing).count()}")
        print(f"Remaining Users:    {db.query(User).count()}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    clear_all_raw_data()
