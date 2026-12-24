"""
Find Everything — Comprehensive Jaipur Seed Data (125+ Listings across 30 Non-Medical Categories)
Real tourist landmarks use verified heritage metadata (data_source='verified_info') with NO fake reviews or invented contact info.
Commercial listings are clearly marked data_source='demo'.
"""
from datetime import date, datetime, timedelta
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
if str(ROOT / "ai-engine") not in sys.path:
    sys.path.insert(0, str(ROOT / "ai-engine"))

from embeddings import compute_local_embedding
from backend.app.database import Base, SessionLocal, engine
from backend.app.models import (
    Advertisement,
    Amenity,
    AvailabilitySlot,
    Business,
    BusinessOwner,
    Category,
    City,
    Coupon,
    DealRequest,
    Embedding,
    Inventory,
    Listing,
    ListingAmenity,
    ListingImage,
    Location,
    Menu,
    MenuItem,
    MerchantOffer,
    Offer,
    PlatformSetting,
    Product,
    Profile,
    Role,
    Room,
    Subcategory,
    User,
)
from backend.app.security import hash_password
from backend.app.utils import slugify

# Carefully curated, distinct Unsplash photo URLs grouped by visual theme
PHOTOS = {
    "jaipur_hero": [
        "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1600&q=85",  # Hawa Mahal
        "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80",  # Amber Fort
        "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",  # Heritage Palace
        "https://images.unsplash.com/photo-1587295656906-b06dca8f2340?auto=format&fit=crop&w=1200&q=80",  # Jaipur Architecture
        "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1200&q=80",  # Pink City
        "https://images.unsplash.com/photo-1609137144813-7d9921338f24?auto=format&fit=crop&w=1200&q=80",  # Jal Mahal style
        "https://images.unsplash.com/photo-1627894483216-2138af692e32?auto=format&fit=crop&w=1200&q=80",  # Rajasthan fort
        "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1200&q=80",  # Patrika gate / archway
        "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80",  # Indian heritage
        "https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=1200&q=80",  # Arch courtyard
    ],
    "cafes": [
        "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1000&q=80",
    ],
    "restaurants": [
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=1000&q=80",
    ],
    "hotels": [
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1000&q=80",
    ],
    "movies": [
        "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1000&q=80",
    ],
    "events": [
        "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80",
    ],
    "shopping": [
        "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=1000&q=80",
    ],
    "gaming": [
        "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1000&q=80",
    ],
    "adventure": [
        "https://images.unsplash.com/photo-1533240332313-0db49b459ad6?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=1000&q=80",
    ],
    "parks": [
        "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=1000&q=80",
    ],
    "sports": [
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=1000&q=80",
    ],
    "library": [
        "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80",
    ],
    "salon": [
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=80",
    ],
    "gym": [
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1000&q=80",
    ],
    "services": [
        "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1588702547919-26089e690ecc?auto=format&fit=crop&w=1000&q=80",
    ],
    "electronics": [
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1000&q=80",
    ],
    "pg": [
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80",
    ],
    "party": [
        "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=1000&q=80",
    ],
    "transport": [
        "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=80",
    ],
    "coworking": [
        "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=1000&q=80",
    ],
    "pets": [
        "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1000&q=80",
    ],
    "jobs": [
        "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80",
    ],
}

# 30 non-medical categories
CATEGORIES = [
    ("Cafes", "cafes", "Coffee", "Rooftop, aesthetic, budget & work-friendly cafes", True),
    ("Restaurants", "restaurants", "UtensilsCrossed", "Rajasthani thali, fine dining & family spots", True),
    ("Tourist Places", "tourist-places", "Landmark", "Forts, palaces, museums & iconic heritage", True),
    ("Hotels", "hotels", "Building2", "Heritage havelis, boutique & budget stays", True),
    ("Resorts", "resorts", "Palmtree", "Luxury retreats & pool resorts near Kukas", True),
    ("Villas", "villas", "Home", "Private pool villas & staycation farmhouses", True),
    ("Movies", "movies", "Film", "Multiplexes, iconic cinemas & showtime deals", True),
    ("Events", "events", "Calendar", "Live music, stand-up comedy & city festivals", True),
    ("Shopping", "shopping", "ShoppingBag", "Malls, lifestyle stores & Jaipur boutiques", True),
    ("Gaming Zones", "gaming-zones", "Gamepad2", "PS5 lounges, VR arenas, bowling & arcades", True),
    ("Adventure", "adventure", "Mountain", "Ziplining, ATV rides, treks & safaris", True),
    ("Travel", "travel", "Compass", "Weekend getaways, heritage walks & day tours", True),
    ("Nightlife", "nightlife", "Music", "Rooftop lounges, DJ nights & late-night vibes", True),
    ("Street Food", "street-food", "Flame", "Kachori, lassi, chaat & Old City legends", True),
    ("Photography Spots", "photography-spots", "Camera", "Sunrise arches, sunset forts & photo trails", True),
    ("Parks and Gardens", "parks-and-gardens", "Trees", "Lush gardens, jogging loops & picnic lawns", False),
    ("Sports and Turf", "sports-and-turf", "Trophy", "Box cricket, football turfs & pickleball", False),
    ("Education and Libraries", "education-and-libraries", "BookOpen", "24/7 reading rooms, study cafes & libraries", False),
    ("Salons and Spas", "salons-and-spas", "Scissors", "Grooming studios, wellness spas & styling", False),
    ("Gyms and Fitness", "gyms-and-fitness", "Dumbbell", "CrossFit boxes, yoga studios & gyms", False),
    ("Home Services", "home-services", "Wrench", "Cleaning, AC repair, electrical & carpentry", False),
    ("Electronics and Repairs", "electronics-and-repairs", "Laptop", "Laptop chargers, phone repairs & tech shops", False),
    ("PG and Rental Properties", "pg-and-rental-properties", "KeyRound", "Student PGs, coliving & furnished flats", False),
    ("Party Venues", "party-venues", "PartyPopper", "Birthday terraces, poolside lawns & halls", False),
    ("Transportation", "transportation", "Car", "Self-drive rentals, bikes & city transfers", False),
    ("Local Markets", "local-markets", "Store", "Johari Bazaar, Bapu Bazaar & handicrafts", False),
    ("Coworking Spaces", "coworking-spaces", "Briefcase", "Day passes, cabins & fast WiFi desks", False),
    ("Temples and Heritage", "temples-and-heritage", "Sparkles", "Historic temples, stepwells & sacred sites", False),
    ("Jobs and Internships", "jobs-and-internships", "GraduationCap", "Local Jaipur startups, roles & internships", False),
    ("Pet Services", "pet-services", "PawPrint", "Grooming, boarding, cafes & pet stores (no vet)", False),
]

AREAS = [
    ("Malviya Nagar", "302017", 26.8549, 75.8056),
    ("Mansarovar", "302020", 26.8682, 75.7644),
    ("Vaishali Nagar", "302021", 26.9125, 75.7366),
    ("C-Scheme", "302001", 26.9065, 75.7988),
    ("Raja Park", "302004", 26.8926, 75.8294),
    ("Jagatpura", "302017", 26.8355, 75.8452),
    ("Sitapura", "302022", 26.7824, 75.8270),
    ("Kukas", "302028", 27.0398, 75.8942),
    ("Amer", "302028", 26.9855, 75.8513),
    ("Civil Lines", "302006", 26.9069, 75.7755),
    ("Bani Park", "302016", 26.9255, 75.7924),
    ("Tonk Road", "302018", 26.8617, 75.7963),
    ("MI Road", "302001", 26.9163, 75.8141),
    ("Johari Bazaar", "302003", 26.9195, 75.8266),
    ("Bapu Bazaar", "302003", 26.9182, 75.8224),
]

AMENITIES = [
    ("Free WiFi", "wifi", "Wifi"),
    ("Parking", "parking", "Car"),
    ("Air Conditioning", "ac", "Wind"),
    ("Outdoor Seating", "outdoor-seating", "Sun"),
    ("Rooftop View", "rooftop", "Eye"),
    ("Pet Friendly", "pet-friendly", "PawPrint"),
    ("Couple Friendly", "couple-friendly", "Heart"),
    ("Family Friendly", "family-friendly", "Users"),
    ("Student Discount", "student-discount", "BadgePercent"),
    ("Swimming Pool", "pool", "Waves"),
    ("Live Music", "music", "Music"),
    ("Wheelchair Access", "wheelchair-access", "Accessibility"),
    ("Photography Allowed", "photo-allowed", "Camera"),
    ("Late Night Open", "late-night", "Moon"),
]

WEEKEND_GETAWAYS = [
    ("Pushkar", "pushkar", "Rajasthan", "Sacred lake town, Brahma Temple & desert sunsets", 26.4897, 74.5511, 145, "Oct – Mar", PHOTOS["jaipur_hero"][6]),
    ("Ajmer", "ajmer", "Rajasthan", "Sufi heritage, Ana Sagar Lake & Aravalli hills", 26.4499, 74.6399, 135, "Oct – Mar", PHOTOS["jaipur_hero"][2]),
    ("Udaipur", "udaipur", "Rajasthan", "City of Lakes, grand palaces & romantic rooftops", 24.5854, 73.7125, 395, "Sep – Mar", PHOTOS["jaipur_hero"][5]),
    ("Jodhpur", "jodhpur", "Rajasthan", "The Blue City & towering Mehrangarh Fort", 26.2389, 73.0243, 335, "Oct – Mar", PHOTOS["jaipur_hero"][1]),
    ("Mount Abu", "mount-abu", "Rajasthan", "Rajasthan's cool hill station & Dilwara temples", 24.5926, 72.7156, 495, "Oct – Jun", PHOTOS["parks"][0]),
    ("Ranthambore", "ranthambore", "Rajasthan", "Royal Bengal tiger reserve & ancient fort ruins", 26.0173, 76.5026, 165, "Oct – Apr", PHOTOS["adventure"][0]),
    ("Sariska", "sariska", "Rajasthan", "Forested wildlife sanctuary & Aravalli drives", 27.3100, 76.4300, 110, "Oct – Mar", PHOTOS["parks"][1]),
    ("Alwar", "alwar", "Rajasthan", "Bala Quila, Siliserh Lake & royal heritage", 27.5530, 76.6346, 150, "Oct – Mar", PHOTOS["jaipur_hero"][8]),
    ("Bhangarh", "bhangarh", "Rajasthan", "17th-century ruins & dramatic Aravalli valley", 27.0962, 76.2862, 85, "Oct – Feb", PHOTOS["jaipur_hero"][3]),
    ("Neemrana", "neemrana", "Rajasthan", "Hilltop heritage fort palace & zip-line thrills", 27.9889, 76.3883, 150, "Oct – Mar", PHOTOS["hotels"][2]),
]

# 16 Real Jaipur Tourist Destinations (verified heritage info, NO fabricated reviews/contacts)
REAL_TOURIST_PLACES = [
    ("Hawa Mahal", "Old City (Badi Choupar)", 26.9239, 75.8267, 50, "₹50 Indian / ₹200 Foreign (verify official counter)", "09:00", "17:00", 60, "08:30 AM – 10:00 AM", "Iconic 1799 sandstone palace with 953 sculpted jharokha windows.", "Built in 1799 by Maharaja Sawai Pratap Singh to let royal ladies observe street festivals in privacy. Designed by Lal Chand Ustad in the shape of Krishna's crown.", "Best shot from rooftop cafes directly opposite the facade at sunrise."),
    ("Amber Fort", "Amer", 26.9855, 75.8513, 100, "₹100 Indian / ₹550 Foreign (composite options available)", "08:00", "17:30", 150, "08:00 AM – 10:30 AM", "UNESCO hilltop fortress featuring Sheesh Mahal & Maota Lake.", "Constructed by Raja Man Singh I and expanded by Jai Singh I, Amber Fort blends Rajput and Mughal architecture with mirror-inlaid halls.", "Morning light hits Maota Lake reflections cleanly; evening light & sound show."),
    ("Nahargarh Fort", "Amer Road Hills", 26.9373, 75.8155, 50, "₹50 Indian / ₹200 Foreign", "10:00", "17:30", 90, "04:30 PM – Sunset", "Hilltop ramparts overlooking the entire illuminated Pink City.", "Originally called Sudarshangarh, built in 1734 by Maharaja Sawai Jai Singh II as a defensive retreat crowning the Aravalli ridge.", "Jaipur's most popular panoramic sunset & city-lights overlook."),
    ("Jaigarh Fort", "Amer Hills", 26.9851, 75.8456, 75, "₹75–₹150 (verify at gate)", "09:00", "17:00", 120, "09:00 AM – 12:00 PM", "Hilltop citadel housing Jaivana, the world's largest cannon on wheels.", "Built in 1726 to protect Amber Fort below, featuring massive rainwater harvesting tanks and interconnected rampart tunnels.", "Dramatic ridge views down toward Amber Fort and Maota Lake."),
    ("Jal Mahal", "Amer Road (Man Sagar Lake)", 26.9535, 75.8461, 0, "Free promenade viewing (interior closed)", "00:00", "23:59", 45, "Sunrise or Sunset", "Floating red sandstone palace centered in Man Sagar Lake.", "Five-storied Rajput palace where four levels remain submerged beneath the lake when full, framed by the Nahargarh hills.", "Golden hour reflection shots from the eastern lakeside promenade."),
    ("City Palace", "Old City (Jaleb Chowk)", 26.9258, 75.8237, 200, "₹200+ Courtyard / Higher for Royal Suites (official counter)", "09:30", "17:00", 120, "09:30 AM – 11:30 AM", "Royal residence famous for Pritam Niwas Chowk & Chandra Mahal.", "Founded alongside Jaipur city by Maharaja Sawai Jai Singh II, combining Rajput, Mughal, and European design courts.", "Peacock Gate inside Pritam Niwas Chowk is one of India's most photographed courtyards."),
    ("Jantar Mantar", "Old City (Near City Palace)", 26.9247, 75.8246, 50, "₹50 Indian / ₹200 Foreign", "09:00", "16:30", 75, "10:00 AM – 12:00 PM", "UNESCO astronomical observatory with the giant Samrat Yantra sundial.", "Completed in 1734 by Maharaja Sawai Jai Singh II, containing 19 masonry astronomical instruments accurate to seconds.", "Strong midday shadows highlight the geometric scale of Samrat Yantra."),
    ("Albert Hall Museum", "Ram Niwas Garden", 26.9116, 75.8195, 40, "₹40 Indian / ₹300 Foreign", "09:00", "17:00", 90, "Late afternoon & night illumination", "Rajasthan's oldest museum in striking Indo-Saracenic architecture.", "Designed by Sir Samuel Swinton Jacob and opened in 1887, displaying carpets, miniatures, weaponry, and an Egyptian mummy.", "Illuminated facade after sunset is stunning from Ram Niwas Garden lawn."),
    ("Patrika Gate", "Jawahar Circle", 26.8439, 75.8020, 0, "Free public entry", "06:00", "22:00", 40, "06:30 AM – 08:30 AM", "Kaleidoscopic hand-painted ninth gate showcasing Rajasthan regions.", "Modern tribute gate at the entrance of Jawahar Circle celebrating motifs from Mewar, Marwar, Shekhawati, and Jaipur.", "Arrive early morning for symmetrical archway photos without heavy crowds."),
    ("Birla Mandir", "Tonk Road (Moti Dungri)", 26.8922, 75.8155, 0, "Free entry", "08:00", "20:00", 60, "05:30 PM – 07:30 PM", "Luminous white Makrana marble temple dedicated to Lakshmi-Narayan.", "Built in 1988 beneath Moti Dungri hill with finely carved mythological panels and tranquil marble terraces.", "Glowing white domes against dusk skies; respectful modest photography rules apply."),
    ("Galta Ji", "Galta Gate (East Hills)", 26.9173, 75.8548, 0, "Free entry (nominal camera fee may apply)", "05:00", "21:00", 90, "Sunrise or late afternoon", "Ancient sandstone pilgrimage temple complex tucked in a rocky gorge.", "Known for seven natural freshwater kunds carved into the Aravalli hills alongside historic pink-stone pavilions.", "Dramatic cliffside architecture; keep bags secured near resident monkeys."),
    ("Panna Meena Ka Kund", "Amer", 26.9888, 75.8520, 0, "Free public viewing", "07:00", "18:00", 35, "07:30 AM – 09:30 AM", "16th-century symmetrical geometric stepwell near Amber Fort.", "Constructed with crisscrossing diagonal staircases designed to store monsoon water and act as a cool community gathering space.", "Iconic symmetrical geometry best viewed from the upper terrace."),
    ("Sisodia Rani Garden", "Agra Road", 26.8936, 75.8628, 50, "₹50 Indian / ₹200 Foreign", "08:00", "17:00", 60, "09:00 AM – 11:00 AM", "Tiered Mughal-Rajput garden lined with murals & fountains.", "Commissioned in 1728 by Maharaja Sawai Jai Singh II for Queen Sisodia Rani, featuring painted pavilions depicting Radha-Krishna.", "Terraced fountains and lush shaded arches make wonderful portrait backdrops."),
    ("Central Park", "Prithviraj Road (C-Scheme)", 26.9056, 75.8058, 0, "Free entry", "05:00", "21:00", 60, "06:00 AM – 08:30 AM", "Jaipur's largest urban park featuring a 5 km jogging track & giant flag.", "Green lung of central Jaipur hosting morning runners, birdwatchers, and calm evening strolls near Rambagh.", "Sunrise joggers, wide lawns, and the monumental tricolor flagpole."),
    ("Jawahar Circle", "JLN Marg (Malviya Nagar)", 26.8427, 75.8007, 0, "Free entry", "05:00", "22:00", 60, "06:30 PM – 08:30 PM", "One of Asia's largest circular parks with musical fountain evenings.", "Landscaped circular promenade anchored by Patrika Gate, jogging tracks, rose gardens, and evening water shows.", "Evening lights paired with Patrika Gate right at the north entrance."),
    ("World Trade Park", "Malviya Nagar (JLN Marg)", 26.8529, 75.8050, 0, "Free entry (shopping & dining separate)", "11:00", "22:00", 120, "Afternoon or Evening", "Landmark blue-glass shopping, cinema & dining destination in Jaipur.", "Two iconic skybridge-connected blocks housing international retail, Cinepolis multiplex, food court, and Jaipur Street bazaar zone.", "Bold modern glass facade creates great twilight architectural shots."),
]

# Helper to build rich demo listings across ALL 29 remaining categories (105+ items)
def _build_demo_listings():
    items = []
    # 1. Cafes (12)
    cafe_defs = [
        ("Tapri Rooftop Lounge (Demo)", "C-Scheme", 26.9082, 75.8012, 350, 750, ["rooftop-cafes", "sunset", "aesthetic-cafes", "couple-friendly-cafes"], ["date-night", "friends-hangout", "peaceful-evening"], True, False),
        ("Pink City Roast House (Demo)", "Malviya Nagar", 26.8588, 75.8085, 250, 550, ["work-friendly-cafes", "aesthetic-cafes", "budget-cafes"], ["study-and-work", "solo-exploration"], True, False),
        ("Hawa View Terrace Cafe (Demo)", "Johari Bazaar", 26.9242, 75.8260, 300, 700, ["rooftop-cafes", "couple-friendly-cafes", "aesthetic-cafes"], ["date-night", "peaceful-evening"], True, True),
        ("Chai & Canvas Studio (Demo)", "Vaishali Nagar", 26.9138, 75.7412, 180, 420, ["budget-cafes", "student-friendly-cafes", "aesthetic-cafes"], ["friends-hangout", "study-and-work"], False, True),
        ("Pawfect Courtyard Cafe (Demo)", "Civil Lines", 26.9089, 75.7741, 300, 650, ["pet-friendly-cafes", "aesthetic-cafes"], ["friends-hangout", "peaceful-evening"], False, True),
        ("Aravalli Dusk Espresso (Demo)", "Raja Park", 26.8935, 75.8312, 220, 480, ["budget-cafes", "student-friendly-cafes"], ["friends-hangout", "food-exploration"], False, False),
        ("Bani Park Veranda Brews (Demo)", "Bani Park", 26.9268, 75.7908, 280, 620, ["work-friendly-cafes", "pet-friendly-cafes"], ["solo-exploration", "study-and-work"], False, True),
        ("Mansarovar Matcha & Bakes (Demo)", "Mansarovar", 26.8669, 75.7689, 190, 450, ["budget-cafes", "student-friendly-cafes", "aesthetic-cafes"], ["friends-hangout", "birthday-celebration"], False, False),
        ("Moonlight Fort Terrace (Demo)", "Amer", 26.9822, 75.8535, 450, 950, ["rooftop-cafes", "couple-friendly-cafes"], ["date-night", "peaceful-evening"], True, True),
        ("MI Road Midnight Drip (Demo)", "MI Road", 26.9154, 75.8128, 260, 580, ["late-night-restaurants", "work-friendly-cafes"], ["study-and-work", "friends-hangout"], False, False),
        ("Jagatpura Study Cup (Demo)", "Jagatpura", 26.8371, 75.8475, 140, 320, ["budget-cafes", "student-friendly-cafes", "work-friendly-cafes"], ["study-and-work", "solo-exploration"], False, False),
        ("Kukas Pinewood Coffee Bar (Demo)", "Kukas", 27.0365, 75.8910, 400, 850, ["aesthetic-cafes", "couple-friendly-cafes"], ["date-night", "adventurous"], False, True),
    ]
    for i, (t, a, la, ln, p1, p2, cols, moods, tr, hg) in enumerate(cafe_defs):
        items.append((t, "cafes", a, la, ln, p1, p2, f"₹{p1}–₹{p2} for one", "person", "cafe", PHOTOS["cafes"][i % len(PHOTOS["cafes"])], cols, moods, tr, hg, "09:00", "23:30", 4.3 + (i % 6) * 0.1, 140 + i * 28, True, ["wifi", "ac", "outdoor-seating", "couple-friendly"]))

    # 2. Restaurants (10)
    rest_defs = [
        ("Rajputana Courtyard Thali (Demo)", "MI Road", 26.9171, 75.8162, 450, 900, ["traditional-rajasthani-food", "family-restaurants"], ["family-outing", "food-exploration"], True, False),
        ("Saffron Haveli Fine Dining (Demo)", "Civil Lines", 26.9052, 75.7782, 1200, 2600, ["fine-dining", "couple-friendly-cafes"], ["date-night", "birthday-celebration"], True, False),
        ("Raja Park Spice Route (Demo)", "Raja Park", 26.8908, 75.8281, 350, 750, ["family-restaurants", "late-night-restaurants"], ["family-outing", "friends-hangout"], True, False),
        ("Amber Lantern Rooftop Dining (Demo)", "Amer", 26.9795, 75.8498, 650, 1400, ["rooftop-cafes", "fine-dining"], ["date-night", "peaceful-evening"], False, True),
        ("C-Scheme Modern Tandoor (Demo)", "C-Scheme", 26.9098, 75.7975, 550, 1100, ["fine-dining", "family-restaurants"], ["friends-hangout", "food-exploration"], False, False),
        ("Vaishali Night Kitchen (Demo)", "Vaishali Nagar", 26.9110, 75.7341, 300, 650, ["late-night-restaurants", "family-restaurants"], ["friends-hangout", "food-exploration"], False, False),
        ("Malviya Greens Bistro (Demo)", "Malviya Nagar", 26.8511, 75.8031, 420, 880, ["family-restaurants", "couple-friendly-cafes"], ["family-outing", "birthday-celebration"], False, False),
        ("Tonk Road Royal Dal Baati (Demo)", "Tonk Road", 26.8634, 75.7991, 280, 560, ["traditional-rajasthani-food", "family-restaurants"], ["family-outing", "food-exploration"], False, True),
        ("Bani Park Heritage Kitchen (Demo)", "Bani Park", 26.9241, 75.7945, 500, 980, ["traditional-rajasthani-food", "fine-dining"], ["date-night", "solo-exploration"], False, False),
        ("Sitapura Techpark Diner (Demo)", "Sitapura", 26.7848, 75.8295, 220, 480, ["budget-cafes", "family-restaurants"], ["friends-hangout", "food-exploration"], False, False),
    ]
    for i, (t, a, la, ln, p1, p2, cols, moods, tr, hg) in enumerate(rest_defs):
        items.append((t, "restaurants", a, la, ln, p1, p2, f"₹{p1}–₹{p2} approx.", "person", "restaurant", PHOTOS["restaurants"][i % len(PHOTOS["restaurants"])], cols, moods, tr, hg, "11:30", "23:45", 4.2 + (i % 6) * 0.12, 210 + i * 33, True, ["parking", "ac", "family-friendly", "couple-friendly"]))

    # 3. Hotels (6)
    hotel_defs = [
        ("Pink Arch Heritage Haveli (Demo)", "Bani Park", 26.9275, 75.7932, 3400, 6800, True, False),
        ("Hawa Mahal View Inn (Demo)", "Johari Bazaar", 26.9225, 75.8255, 1600, 2900, True, False),
        ("Civil Lines Boutique Stay (Demo)", "Civil Lines", 26.9061, 75.7720, 4200, 8500, False, True),
        ("Sindhi Camp Comfort Hotel (Demo)", "MI Road", 26.9199, 75.8025, 1400, 2500, False, False),
        ("Malviya Business Suites (Demo)", "Malviya Nagar", 26.8565, 75.8072, 2800, 4900, False, False),
        ("Tonk Road Courtyard Hotel (Demo)", "Tonk Road", 26.8602, 75.7950, 2200, 3900, False, False),
    ]
    for i, (t, a, la, ln, p1, p2, tr, hg) in enumerate(hotel_defs):
        items.append((t, "hotels", a, la, ln, p1, p2, f"₹{p1:,}/night", "night", "hotel", PHOTOS["hotels"][i % len(PHOTOS["hotels"])], ["stays"], ["family-outing", "date-night"], tr, hg, "00:00", "23:59", 4.4 + (i % 4) * 0.1, 180 + i * 40, True, ["wifi", "parking", "ac", "family-friendly", "couple-friendly"]))

    # 4. Resorts (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Kukas Royal Retreat & Spa (Demo)", "Kukas", 27.0432, 75.8991, 8500, 16000),
        ("Aravalli Horizon Resort (Demo)", "Amer", 26.9985, 75.8620, 6200, 11500),
        ("Saffron Dunes Pool Resort (Demo)", "Kukas", 27.0340, 75.8870, 7400, 13800),
        ("Jagatpura Oasis Resort (Demo)", "Jagatpura", 26.8280, 75.8540, 4800, 9200),
    ]):
        items.append((t, "resorts", a, la, ln, p1, p2, f"₹{p1:,}/night", "night", "hotel", PHOTOS["hotels"][(i + 3) % len(PHOTOS["hotels"])], ["luxury"], ["date-night", "family-outing", "peaceful-evening"], i == 0, False, "00:00", "23:59", 4.6 + (i % 3) * 0.1, 95 + i * 21, True, ["pool", "parking", "ac", "wifi", "family-friendly"]))

    # 5. Villas (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Casa Rosa Private Pool Villa (Demo)", "Kukas", 27.0470, 75.8925, 9500, 14500),
        ("Amber Ridge 10-Guest Villa (Demo)", "Amer", 26.9922, 75.8615, 7900, 12000),
        ("Palm Grove Party Farmhouse (Demo)", "Jagatpura", 26.8235, 75.8588, 6800, 11000),
        ("Vaishali Courtyard Staycation Villa (Demo)", "Vaishali Nagar", 26.9175, 75.7295, 5900, 9800),
    ]):
        items.append((t, "villas", a, la, ln, p1, p2, f"₹{p1:,}/night (group)", "night", "hotel", PHOTOS["hotels"][(i + 6) % len(PHOTOS["hotels"])], ["private-pool", "group"], ["friends-hangout", "birthday-celebration"], i < 2, True, "12:00", "23:00", 4.5 + (i % 3) * 0.1, 64 + i * 15, True, ["pool", "parking", "music", "ac", "pet-friendly"]))

    # 6. Movies (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Raj Mandir Classic Cinema (Info/Demo)", "MI Road", 26.9157, 75.8101, 180, 420),
        ("WTP Cinepolis Multiplex (Demo)", "Malviya Nagar", 26.8531, 75.8053, 220, 580),
        ("GT Central ScreenX Plaza (Demo)", "Malviya Nagar", 26.8543, 75.8029, 190, 460),
        ("Vaishali Carnival Movies (Demo)", "Vaishali Nagar", 26.9146, 75.7388, 170, 390),
    ]):
        items.append((t, "movies", a, la, ln, p1, p2, f"₹{p1}–₹{p2} / ticket", "ticket", "movie", PHOTOS["movies"][i % len(PHOTOS["movies"])], ["budget-movies"], ["friends-hangout", "date-night", "family-outing"], i == 0, False, "09:30", "23:55", 4.5 + (i % 3) * 0.1, 320 + i * 40, True, ["ac", "parking", "couple-friendly", "student-discount"]))

    # 7. Events (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Jaipur Acoustic Sunset Jam (Demo)", "C-Scheme", 26.9050, 75.7995, 299, 699),
        ("Friday Stand-Up Comedy Cellar (Demo)", "Malviya Nagar", 26.8562, 75.8061, 249, 499),
        ("Blue Pottery Weekend Workshop (Demo)", "Bani Park", 26.9248, 75.7918, 550, 950),
        ("Raja Park Food & Indie Night (Demo)", "Raja Park", 26.8942, 75.8305, 199, 399),
    ]):
        items.append((t, "events", a, la, ln, p1, p2, f"₹{p1} entry", "person", "event", PHOTOS["events"][i % len(PHOTOS["events"])], ["live-events"], ["friends-hangout", "date-night", "solo-exploration"], i < 2, False, "17:00", "23:00", 4.6, 88 + i * 19, True, ["music", "ac", "student-discount"]))

    # 8. Shopping (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Crystal Palm Lifestyle Mall (Demo)", "C-Scheme", 26.9022, 75.7924, 500, 5000),
        ("GT Bazaar Fashion Arcade (Demo)", "Malviya Nagar", 26.8548, 75.8020, 300, 2500),
        ("Vaishali Craft Collective (Demo)", "Vaishali Nagar", 26.9130, 75.7358, 400, 3500),
        ("MI Road Heritage Emporium (Demo)", "MI Road", 26.9168, 75.8170, 350, 4500),
    ]):
        items.append((t, "shopping", a, la, ln, p1, p2, f"Starts ₹{p1}", "visit", "store", PHOTOS["shopping"][i % len(PHOTOS["shopping"])], ["malls"], ["shopping-mood", "family-outing"], False, False, "10:30", "22:00", 4.3, 145 + i * 25, False, ["ac", "parking"]))

    # 9. Gaming Zones (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("PixelForge PS5 & VR Arena (Demo)", "Malviya Nagar", 26.8576, 75.8045, 199, 600),
        ("StrikeZone Bowling & Arcade (Demo)", "Tonk Road", 26.8594, 75.7977, 350, 850),
        ("Respawn Esports Cafe (Demo)", "Vaishali Nagar", 26.9119, 75.7401, 120, 350),
        ("JumpHigh Trampoline & Gaming Park (Demo)", "Mansarovar", 26.8698, 75.7621, 450, 900),
    ]):
        items.append((t, "gaming-zones", a, la, ln, p1, p2, f"₹{p1}/hr", "hour", "activity", PHOTOS["gaming"][i % len(PHOTOS["gaming"])], ["hangout"], ["friends-hangout", "birthday-celebration", "adventurous"], i == 0, False, "11:00", "23:30", 4.6, 112 + i * 22, True, ["ac", "parking", "student-discount", "wifi"]))

    # 10. Adventure (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Aravalli Dawn Zipline Park (Demo)", "Amer", 26.9890, 75.8590, 850, 1800),
        ("Kukas Offroad ATV Trail (Demo)", "Kukas", 27.0381, 75.8975, 999, 2200),
        ("Pink Horizon Hot Air Experience (Demo)", "Amer", 26.9950, 75.8440, 4500, 9500),
        ("Nahargarh Morning Ridge Trek (Demo)", "Amer", 26.9420, 75.8180, 350, 750),
    ]):
        items.append((t, "adventure", a, la, ln, p1, p2, f"₹{p1}/person", "person", "activity", PHOTOS["adventure"][i % len(PHOTOS["adventure"])], ["thrill"], ["adventurous", "friends-hangout", "solo-exploration"], True, True, "06:00", "18:00", 4.7, 74 + i * 16, True, ["parking", "photo-allowed"]))

    # 11. Travel (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Pink City Heritage Walk Co. (Demo)", "Johari Bazaar", 26.9210, 75.8258, 399, 899),
        ("Jaipur Night Fort Driving Tour (Demo)", "MI Road", 26.9158, 75.8130, 999, 2100),
        ("Pushkar–Ajmer Weekend Shuttle (Demo)", "C-Scheme", 26.9070, 75.7960, 1299, 2800),
    ]):
        items.append((t, "travel", a, la, ln, p1, p2, f"₹{p1}/person", "person", "tour", PHOTOS["jaipur_hero"][(i + 4) % len(PHOTOS["jaipur_hero"])], ["tours"], ["solo-exploration", "family-outing", "adventurous"], False, False, "06:30", "21:00", 4.5, 92, True, ["photo-allowed"]))

    # 12. Nightlife (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Crimson Skydeck Lounge (Demo)", "C-Scheme", 26.9078, 75.7999, 900, 1800),
        ("Velvet Terrace DJ Bar (Demo)", "MI Road", 26.9175, 75.8115, 1100, 2200),
        ("Neon Loft Club & Taproom (Demo)", "Malviya Nagar", 26.8555, 75.8040, 850, 1750),
        ("Raja Park Acoustic Pub (Demo)", "Raja Park", 26.8919, 75.8299, 700, 1500),
    ]):
        items.append((t, "nightlife", a, la, ln, p1, p2, f"₹{p1} for one", "person", "restaurant", PHOTOS["events"][(i + 2) % len(PHOTOS["events"])], ["late-night-restaurants", "rooftop"], ["date-night", "friends-hangout", "birthday-celebration"], i == 0, False, "18:00", "01:30", 4.4 + (i % 3) * 0.1, 165 + i * 24, True, ["rooftop", "music", "late-night", "parking"]))

    # 13. Street Food (5)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Old City Masala Chai & Kachori (Demo)", "Johari Bazaar", 26.9201, 75.8271, 60, 180),
        ("Bapu Bazaar Kulhad Lassi Corner (Demo)", "Bapu Bazaar", 26.9188, 75.8229, 70, 150),
        ("Raja Park Late Chaat Street (Demo)", "Raja Park", 26.8931, 75.8286, 80, 220),
        ("Mansarovar Evening Momo Lane (Demo)", "Mansarovar", 26.8675, 75.7652, 90, 240),
        ("Tonk Phatak Pyaaz Kachori Hub (Demo)", "Tonk Road", 26.8660, 75.7982, 50, 140),
    ]):
        items.append((t, "street-food", a, la, ln, p1, p2, f"₹{p1}–₹{p2}", "person", "place", PHOTOS["restaurants"][(i + 5) % len(PHOTOS["restaurants"])], ["street-food", "budget-cafes"], ["food-exploration", "friends-hangout", "solo-exploration"], i < 2, True, "08:00", "22:30", 4.6, 290 + i * 30, False, ["family-friendly"]))

    # 14. Photography Spots (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Toran Dwar Heritage Arch (Demo Guide)", "Jawahar Circle", 26.8442, 75.8012, 0, 0),
        ("Amer Old Watchtower Overlook (Hidden)", "Amer", 26.9810, 75.8445, 0, 0),
        ("Kishanpole Sunrise Rooftop Point (Demo)", "MI Road", 26.9204, 75.8180, 150, 300),
        ("Gatore Ki Chhatriyan Courtyard", "Amer", 26.9522, 75.8295, 50, 100),
    ]):
        items.append((t, "photography-spots", a, la, ln, p1, p2, "Free" if p1 == 0 else f"₹{p1}", "person", "place", PHOTOS["jaipur_hero"][(i + 7) % len(PHOTOS["jaipur_hero"])], ["sunset", "hidden-gem"], ["peaceful-evening", "solo-exploration", "date-night"], i == 3, True, "06:00", "19:00", 4.7, 84, False, ["photo-allowed"]))

    # 15. Parks and Gardens (3)
    for i, (t, a, la, ln) in enumerate([
        ("Smriti Van Nature Trail", "Tonk Road", 26.8712, 75.8089),
        ("Kanak Vrindavan Valley Garden", "Amer", 26.9598, 75.8435),
        ("Vidhyadhar Bag Heritage Lawn", "Amer", 26.9401, 75.8512),
    ]):
        items.append((t, "parks-and-gardens", a, la, ln, 0, 50, "Free / ₹30 nominal", "person", "place", PHOTOS["parks"][i % len(PHOTOS["parks"])], ["nature"], ["peaceful-evening", "family-outing", "solo-exploration"], False, True, "05:30", "19:30", 4.5, 118, False, ["parking", "family-friendly", "photo-allowed"]))

    # 16. Sports and Turf (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Jaipur Strikers Box Cricket Turf (Demo)", "Mansarovar", 26.8691, 75.7671, 800, 1400),
        ("Vaishali Smash Badminton & Pickleball (Demo)", "Vaishali Nagar", 26.9152, 75.7330, 450, 900),
        ("Sitapura Night Football Arena (Demo)", "Sitapura", 26.7860, 75.8312, 1000, 1600),
    ]):
        items.append((t, "sports-and-turf", a, la, ln, p1, p2, f"₹{p1}/hr", "hour", "activity", PHOTOS["sports"][i % len(PHOTOS["sports"])], ["sports"], ["friends-hangout", "adventurous"], False, False, "06:00", "23:30", 4.5, 76, True, ["parking", "late-night"]))

    # 17. Education and Libraries (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("FocusDesk 24x7 Reading Room (Demo)", "Malviya Nagar", 26.8559, 75.8091, 600, 1200),
        ("Gopalpura Quiet Study Library (Demo)", "Tonk Road", 26.8725, 75.7920, 500, 950),
        ("Mansarovar Scholars Lounge (Demo)", "Mansarovar", 26.8662, 75.7605, 550, 1100),
    ]):
        items.append((t, "education-and-libraries", a, la, ln, p1, p2, f"₹{p1}/month", "month", "service", PHOTOS["library"][i % len(PHOTOS["library"])], ["study"], ["study-and-work", "solo-exploration"], False, False, "00:00", "23:59", 4.6, 94, True, ["wifi", "ac", "student-discount"]))

    # 18. Salons and Spas (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Crimson Glow Unisex Salon (Demo)", "C-Scheme", 26.9061, 75.8015, 400, 1800),
        ("Sandalwood Serenity Spa (Demo)", "Vaishali Nagar", 26.9140, 75.7375, 1200, 3200),
        ("Raja Park Grooming Bar (Demo)", "Raja Park", 26.8920, 75.8301, 250, 900),
    ]):
        items.append((t, "salons-and-spas", a, la, ln, p1, p2, f"Starts ₹{p1}", "session", "service", PHOTOS["salon"][i % len(PHOTOS["salon"])], ["grooming"], ["peaceful-evening", "solo-exploration"], False, False, "10:00", "21:30", 4.5, 120, True, ["ac", "parking"]))

    # 19. Gyms and Fitness (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("IronPulse CrossFit & Gym (Demo)", "Malviya Nagar", 26.8570, 75.8068, 1500, 2800),
        ("Aravalli Sunrise Yoga Studio (Demo)", "Civil Lines", 26.9081, 75.7765, 900, 1800),
        ("FlexZone Strength Club (Demo)", "Vaishali Nagar", 26.9102, 75.7351, 1300, 2500),
    ]):
        items.append((t, "gyms-and-fitness", a, la, ln, p1, p2, f"₹{p1}/month", "month", "service", PHOTOS["gym"][i % len(PHOTOS["gym"])], ["fitness"], ["solo-exploration", "adventurous"], False, False, "05:30", "22:30", 4.5, 110, True, ["ac", "parking"]))

    # 20. Home Services (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("PinkCity QuickFix AC & Electrical (Demo)", "Malviya Nagar", 26.8535, 75.8098, 299, 899),
        ("SparkleHome Deep Cleaning Crew (Demo)", "Mansarovar", 26.8651, 75.7662, 799, 2499),
        ("JaipurWood Carpentry & Painting (Demo)", "Vaishali Nagar", 26.9160, 75.7399, 399, 1200),
    ]):
        items.append((t, "home-services", a, la, ln, p1, p2, f"Visit ₹{p1}", "visit", "service", PHOTOS["services"][i % len(PHOTOS["services"])], ["home"], ["family-outing"], False, False, "08:00", "20:00", 4.4, 88, True, []))

    # 21. Electronics and Repairs (4) — includes Lenovo laptop charger demo inventory!
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("TechSpark Laptop Repair & Chargers (Demo)", "Malviya Nagar", 26.8540, 75.8075, 250, 2200),
        ("Raisa Plaza Mobile & Mac Care (Demo)", "MI Road", 26.9148, 75.8122, 300, 3500),
        ("ByteCare Computer Hub (Demo)", "Mansarovar", 26.8679, 75.7630, 200, 1800),
        ("Jagatpura Gadget Accessories (Demo)", "Jagatpura", 26.8362, 75.8440, 199, 1600),
    ]):
        items.append((t, "electronics-and-repairs", a, la, ln, p1, p2, f"Starts ₹{p1}", "item", "store", PHOTOS["electronics"][i % len(PHOTOS["electronics"])], ["tech", "offline-finder"], ["study-and-work"], i == 0, False, "10:00", "21:00", 4.5, 134, True, ["parking", "student-discount"]))

    # 22. PG and Rental Properties (4)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("ScholarNest Student PG (Demo)", "Malviya Nagar", 26.8518, 75.8112, 6500, 10500),
        ("CampusView Boys/Co-ed Coliving (Demo)", "Jagatpura", 26.8330, 75.8482, 5800, 9500),
        ("Sitapura Tech Intern Residences (Demo)", "Sitapura", 26.7838, 75.8255, 6200, 9800),
        ("Bani Park Studio Rentals (Demo)", "Bani Park", 26.9260, 75.7950, 8500, 14000),
    ]):
        items.append((t, "pg-and-rental-properties", a, la, ln, p1, p2, f"₹{p1:,}/month", "month", "stay", PHOTOS["pg"][i % len(PHOTOS["pg"])], ["student-pg"], ["study-and-work", "solo-exploration"], False, False, "08:00", "22:00", 4.4, 72, True, ["wifi", "ac", "parking"]))

    # 23. Party Venues (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Ruby Terrace Birthday Venue (Demo)", "Malviya Nagar", 26.8551, 75.8022, 4500, 12000),
        ("Poolside Bash Lawn & Music Deck (Demo)", "Jagatpura", 26.8295, 75.8510, 7500, 18000),
        ("C-Scheme Private Celebration Hall (Demo)", "C-Scheme", 26.9044, 75.8002, 4900, 11000),
    ]):
        items.append((t, "party-venues", a, la, ln, p1, p2, f"From ₹{p1:,}", "event", "venue", PHOTOS["party"][i % len(PHOTOS["party"])], ["birthdays", "under-5000"], ["birthday-celebration", "friends-hangout"], True, False, "11:00", "23:55", 4.6, 84, True, ["pool", "music", "parking", "ac"]))

    # 24. Transportation (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("JaipurZoom Bike & Scooty Rentals (Demo)", "MI Road", 26.9178, 75.8080, 399, 799),
        ("RoyalWheels Self-Drive Cars (Demo)", "Civil Lines", 26.9075, 75.7749, 1499, 3200),
        ("PinkCity Tempo & Group Cabs (Demo)", "Tonk Road", 26.8620, 75.7945, 1999, 4500),
    ]):
        items.append((t, "transportation", a, la, ln, p1, p2, f"₹{p1}/day", "day", "service", PHOTOS["transport"][i % len(PHOTOS["transport"])], ["rentals"], ["adventurous", "friends-hangout"], False, False, "06:00", "23:00", 4.4, 96, True, ["student-discount"]))

    # 25. Local Markets (3)
    for i, (t, a, la, ln) in enumerate([
        ("Johari Bazaar Heritage Market", "Johari Bazaar", 26.9195, 75.8266),
        ("Bapu Bazaar Jutti & Textile Street", "Bapu Bazaar", 26.9182, 75.8224),
        ("Tripolia & Nehru Bazaar Crafts", "MI Road", 26.9218, 75.8205),
    ]):
        items.append((t, "local-markets", a, la, ln, 200, 3000, "Free browse · starts ₹200", "visit", "place", PHOTOS["shopping"][(i + 2) % len(PHOTOS["shopping"])], ["bazaar", "hidden-gem"], ["shopping-mood", "family-outing", "solo-exploration"], i < 2, False, "10:30", "21:00", 4.6, 260, False, ["photo-allowed"]))

    # 26. Coworking Spaces (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("C-Scheme Founders Desk (Demo)", "C-Scheme", 26.9069, 75.7968, 349, 999),
        ("Malviya WorkHub & Pods (Demo)", "Malviya Nagar", 26.8544, 75.8081, 299, 850),
        ("Vaishali Studio Cowork (Demo)", "Vaishali Nagar", 26.9135, 75.7361, 249, 750),
    ]):
        items.append((t, "coworking-spaces", a, la, ln, p1, p2, f"₹{p1}/day pass", "day", "service", PHOTOS["coworking"][i % len(PHOTOS["coworking"])], ["remote-work"], ["study-and-work", "solo-exploration"], False, False, "08:00", "22:00", 4.6, 78, True, ["wifi", "ac", "parking"]))

    # 27. Temples and Heritage (3)
    for i, (t, a, la, ln) in enumerate([
        ("Govind Dev Ji Temple", "Johari Bazaar", 26.9288, 75.8240),
        ("Moti Dungri Ganesh Temple", "Tonk Road", 26.8938, 75.8165),
        ("Garh Ganesh Hill Shrine", "Amer", 26.9395, 75.8190),
    ]):
        items.append((t, "temples-and-heritage", a, la, ln, 0, 0, "Free entry", "person", "place", PHOTOS["jaipur_hero"][(i + 8) % len(PHOTOS["jaipur_hero"])], ["heritage", "spiritual"], ["peaceful-evening", "family-outing", "solo-exploration"], i == 0, False, "05:00", "21:00", 4.8, 0, False, ["family-friendly"]))

    # 28. Jobs and Internships (3)
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("Jaipur Startup Hub — Tech Internships (Demo)", "Sitapura", 26.7830, 75.8280, 0, 0),
        ("PinkCity Creative — Design Roles (Demo)", "C-Scheme", 26.9073, 75.7980, 0, 0),
        ("Malviya Retail & Ops Careers (Demo)", "Malviya Nagar", 26.8560, 75.8049, 0, 0),
    ]):
        items.append((t, "jobs-and-internships", a, la, ln, p1, p2, "Free to apply", "application", "job", PHOTOS["jobs"][i % len(PHOTOS["jobs"])], ["careers"], ["study-and-work"], False, False, "09:30", "18:30", 4.3, 42, False, []))

    # 29. Pet Services (3) — strictly non-veterinary
    for i, (t, a, la, ln, p1, p2) in enumerate([
        ("HappyPaws Grooming & Spa Studio (Demo)", "Vaishali Nagar", 26.9128, 75.7380, 499, 1499),
        ("TailWag Pet Boarding & Daycare (Demo)", "Civil Lines", 26.9092, 75.7735, 599, 1299),
        ("FurBox Pet Bakery & Supplies (Demo)", "Raja Park", 26.8938, 75.8278, 250, 1100),
    ]):
        items.append((t, "pet-services", a, la, ln, p1, p2, f"Starts ₹{p1}", "session", "service", PHOTOS["pets"][i % len(PHOTOS["pets"])], ["non-vet"], ["friends-hangout", "family-outing"], False, False, "09:00", "20:00", 4.6, 58, True, ["pet-friendly", "parking"]))

    return items


def run_seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Roles
        for r, d in [
            ("customer", "Customer explorer"),
            ("merchant", "Business owner"),
            ("admin", "Platform admin"),
            ("super_admin", "Super admin"),
        ]:
            if not db.query(Role).filter(Role.name == r).first():
                db.add(Role(name=r, description=d))
        db.commit()

        # 2. Cities (Jaipur + 10 weekend getaways)
        jaipur = db.query(City).filter(City.slug == "jaipur").first()
        if not jaipur:
            jaipur = City(
                name="Jaipur",
                slug="jaipur",
                state="Rajasthan",
                tagline="The Pink City of Forts, Cafes & Experiences",
                description="Launch city for Find Everything — discover heritage landmarks, rooftops, markets, stays & local services.",
                hero_image_url=PHOTOS["jaipur_hero"][0],
                latitude=26.9124,
                longitude=75.7873,
                distance_from_jaipur_km=0,
                is_launch_city=True,
                is_weekend_getaway=False,
                best_season="Oct – Mar",
            )
            db.add(jaipur)
            db.flush()

        for name, slug, state, tag, la, ln, dist, season, img in WEEKEND_GETAWAYS:
            if not db.query(City).filter(City.slug == slug).first():
                db.add(
                    City(
                        name=name,
                        slug=slug,
                        state=state,
                        tagline=tag,
                        description=f"Popular weekend getaway {dist} km from Jaipur. Best visited in {season}.",
                        hero_image_url=img,
                        latitude=la,
                        longitude=ln,
                        distance_from_jaipur_km=dist,
                        is_launch_city=False,
                        is_weekend_getaway=True,
                        best_season=season,
                    )
                )
        db.commit()

        # 3. Areas / Locations
        loc_map = {}
        for name, pin, la, ln in AREAS:
            sl = slugify(name)
            loc = db.query(Location).filter(Location.city_id == jaipur.id, Location.slug == sl).first()
            if not loc:
                loc = Location(city_id=jaipur.id, name=name, slug=sl, pincode=pin, latitude=la, longitude=ln)
                db.add(loc)
                db.flush()
            loc_map[name.lower()] = loc
        db.commit()

        # 4. Categories (30 non-medical)
        cat_map = {}
        for idx, (name, slug, icon, desc, feat) in enumerate(CATEGORIES):
            c = db.query(Category).filter(Category.slug == slug).first()
            if not c:
                c = Category(name=name, slug=slug, icon_name=icon, description=desc, display_order=idx + 1, is_featured=feat)
                db.add(c)
                db.flush()
                db.add(Subcategory(category_id=c.id, name=f"Top {name}", slug=f"top-{slug}"))
            cat_map[slug] = c
        db.commit()

        # 5. Amenities
        am_map = {}
        for name, slug, icon in AMENITIES:
            a = db.query(Amenity).filter(Amenity.slug == slug).first()
            if not a:
                a = Amenity(name=name, slug=slug, icon_name=icon)
                db.add(a)
                db.flush()
            am_map[slug] = a
        db.commit()

        # Check if listings already seeded
        if db.query(Listing).count() >= 100:
            print(f"Database already seeded with {db.query(Listing).count()} listings. Skipping duplicate insert.")
            return

        # 6. Insert 16 real Jaipur Tourist Destinations (verified heritage info)
        tour_cat = cat_map["tourist-places"]
        seeded_listings: list[Listing] = []
        for idx, (title, area, la, ln, price, fee_txt, otime, ctime, dur, best_t, short_d, hist, photo_info) in enumerate(REAL_TOURIST_PLACES):
            sl = slugify(title)
            if db.query(Listing).filter(Listing.slug == sl).first():
                continue
            l = Listing(
                city_id=jaipur.id,
                category_id=tour_cat.id,
                title=title,
                slug=sl,
                short_description=short_d,
                description=f"{short_d} {hist}",
                listing_type="destination",
                area_name=area,
                address=f"{title}, {area}, Jaipur, Rajasthan",
                latitude=la,
                longitude=ln,
                price_min=price,
                price_max=price,
                price_label="Free Entry" if price == 0 else f"₹{price} entry",
                price_unit="person",
                rating=4.6 if idx < 8 else 4.5,
                review_count=0,  # Never fabricate reviews for real places
                is_verified=True,
                data_source="verified_info",
                approval_status="approved",
                is_featured=(idx < 8),
                is_trending=(idx < 6),
                is_hidden_gem=(title in ("Panna Meena Ka Kund", "Galta Ji", "Sisodia Rani Garden")),
                instant_booking=False,
                official_ticket_url="https://obms-tourist.rajasthan.gov.in/",
                opening_time=otime,
                closing_time=ctime,
                best_time_to_visit=best_t,
                visiting_duration_mins=dur,
                entry_fee_text=fee_txt,
                history_text=hist,
                photography_info=photo_info,
                mood_tags_json=["solo-exploration", "family-outing", "peaceful-evening"] + (["date-night"] if idx in (0, 2, 4) else []),
                collection_tags_json=["heritage", "jaipur-icon"] + (["sunset"] if "sunset" in best_t.lower() or "sunset" in photo_info.lower() else []),
                faqs_json=[
                    {"q": f"What is the best time to visit {title}?", "a": best_t},
                    {"q": "How long should I plan here?", "a": f"Approximately {dur} minutes for sightseeing and photos."},
                    {"q": "Entry fee details", "a": fee_txt},
                ],
            )
            db.add(l)
            db.flush()
            db.add(ListingImage(listing_id=l.id, image_url=PHOTOS["jaipur_hero"][idx % len(PHOTOS["jaipur_hero"])], alt_text=title, is_primary=True, display_order=0))
            db.add(ListingImage(listing_id=l.id, image_url=PHOTOS["jaipur_hero"][(idx + 3) % len(PHOTOS["jaipur_hero"])], alt_text=f"{title} architecture", is_primary=False, display_order=1))
            for am_slug in ["photo-allowed", "family-friendly", "parking"]:
                db.add(ListingAmenity(listing_id=l.id, amenity_id=am_map[am_slug].id))
            seeded_listings.append(l)

        # 7. Insert 105+ demo commercial listings across all 29 other categories
        demo_items = _build_demo_listings()
        for idx, (title, cat_slug, area, la, ln, p1, p2, plabel, punit, ltype, img_url, cols, moods, tr, hg, otime, ctime, rating, rev_cnt, instant, ams) in enumerate(demo_items):
            sl = slugify(title)
            if db.query(Listing).filter(Listing.slug == sl).first():
                continue
            cat = cat_map[cat_slug]
            l = Listing(
                city_id=jaipur.id,
                location_id=loc_map.get(area.lower()).id if area.lower() in loc_map else None,
                category_id=cat.id,
                title=title,
                slug=sl,
                short_description=f"Curated demonstration listing in {area}, Jaipur under {cat.name}.",
                description=(
                    f"{title} is a clearly labelled demonstration listing representing the {cat.name} experience in {area}, Jaipur. "
                    "Use this listing to explore menus, room options, live comparisons, booking workflows, and sandbox checkout."
                ),
                listing_type=ltype,
                area_name=area,
                address=f"Plot {10 + (idx % 90)}, Main Road, {area}, Jaipur, Rajasthan",
                latitude=la,
                longitude=ln,
                price_min=p1,
                price_max=p2,
                price_label=plabel,
                price_unit=punit,
                rating=round(rating, 1),
                review_count=rev_cnt,
                is_verified=False,
                data_source="demo",
                approval_status="approved",
                is_featured=tr,
                is_trending=tr,
                is_hidden_gem=hg,
                instant_booking=instant,
                opening_time=otime,
                closing_time=ctime,
                best_time_to_visit="Evening (6 PM – 9 PM)" if cat_slug in ("cafes", "restaurants", "nightlife") else "Flexible hours",
                visiting_duration_mins=90 if cat_slug in ("cafes", "restaurants") else 120,
                mood_tags_json=moods,
                collection_tags_json=cols,
                faqs_json=[
                    {"q": "Is this a real business?", "a": "This is a clearly labelled demonstration listing for testing Find Everything workflows."},
                    {"q": "Can I test booking here?", "a": "Yes! Use the booking panel to test our double-booking-safe sandbox checkout."},
                ],
            )
            db.add(l)
            db.flush()
            db.add(ListingImage(listing_id=l.id, image_url=img_url, alt_text=title, is_primary=True, display_order=0))
            for am_slug in ams:
                if am_slug in am_map:
                    db.add(ListingAmenity(listing_id=l.id, amenity_id=am_map[am_slug].id))

            # Add sample menu for cafes & restaurants
            if cat_slug in ("cafes", "restaurants") and idx % 2 == 0:
                menu = Menu(listing_id=l.id, name="Signature Menu (Demo)", description="Illustrative items for pre-order & food order testing")
                db.add(menu)
                db.flush()
                sample_items = (
                    [("Cold Brew Tonic", "House espresso poured over citrus tonic", 210, True, True, "Coffee"),
                     ("Artisan Pesto Panini", "Grilled sourdough with fresh basil pesto", 290, True, True, "Small Plates"),
                     ("Rose Cardamom Latte", "Jaipur-inspired spiced latte", 195, True, False, "Coffee"),
                     ("Chocolate Hazelnut Waffle", "Warm crispy waffle with dark ganache", 260, True, False, "Desserts")]
                    if cat_slug == "cafes"
                    else
                    [("Royal Rajasthani Thali", "Dal baati, churma, gatte ki sabzi, ker sangri & buttermilk", 520, True, True, "Thali"),
                     ("Smoked Paneer Tikka", "Char-grilled cottage cheese with mint chutney", 340, True, True, "Starters"),
                     ("Jaipur Laal Maas (Demo)", "Traditional slow-cooked spiced curry", 490, False, True, "Mains"),
                     ("Saffron Malai Rabri", "Chilled kesar pistachio dessert", 190, True, False, "Desserts")]
                )
                for n, dsc, pr, veg, bs, clab in sample_items:
                    db.add(MenuItem(menu_id=menu.id, name=n, description=dsc, price=pr, is_veg=veg, is_bestseller=bs, category_label=clab))

            # Add sample rooms for hotels / resorts / villas
            if cat_slug in ("hotels", "resorts", "villas"):
                db.add(Room(listing_id=l.id, name="Deluxe Heritage Room", description="Spacious AC room with balcony & breakfast option", price_per_night=p1, max_guests=2, total_units=4, amenities_json=["WiFi", "AC", "Breakfast"]))
                db.add(Room(listing_id=l.id, name="Royal Suite / Family Option", description="Larger suite ideal for families or small groups", price_per_night=p2, max_guests=4, total_units=2, amenities_json=["WiFi", "AC", "Bathtub", "View"]))

            # Add availability slots for next 3 days
            if instant:
                for day_off in range(0, 3):
                    sd = date.today() + timedelta(days=day_off)
                    for st, et in [("12:00", "14:00"), ("18:00", "20:00"), ("20:00", "22:00")]:
                        db.add(AvailabilitySlot(listing_id=l.id, slot_date=sd, start_time=st, end_time=et, capacity=16, booked_count=2))

            # Add products & inventory for Electronics / Offline Product Finder
            if cat_slug == "electronics-and-repairs":
                prod_defs = [
                    ("Lenovo 65W USB-C Laptop Charger", "Lenovo", "Chargers", 1499, 2199, 6),
                    ("HP 65W Blue Pin Adapter", "HP", "Chargers", 1199, 1799, 4),
                    ("Apple 20W Fast USB-C Adapter", "Apple", "Accessories", 1699, 1900, 9),
                    ("Laptop SSD Upgrade 512GB NVMe", "Crucial", "Parts", 3299, 4500, 5),
                ]
                for pn, br, clab, pr, mrp, qty in prod_defs:
                    prod = Product(listing_id=l.id, name=pn, brand=br, category_label=clab, price=pr, mrp=mrp, description=f"Demo store stock for {pn} in {area}, Jaipur.")
                    db.add(prod)
                    db.flush()
                    db.add(Inventory(product_id=prod.id, quantity_available=qty, stock_status="in_stock"))

            seeded_listings.append(l)

        db.commit()

        # 8. Build local vector embeddings for all listings
        for l in db.query(Listing).all():
            if not db.query(Embedding).filter(Embedding.listing_id == l.id).first():
                cat_name = l.category.name if l.category else ""
                text = f"{l.title} {cat_name} {l.area_name} {l.short_description or ''} {' '.join(l.mood_tags_json or [])} {' '.join(l.collection_tags_json or [])}"
                db.add(Embedding(listing_id=l.id, content_text=text, vector_json=compute_local_embedding(text), model_name="local-tfidf-v1"))
        db.commit()

        # 9. Coupons
        for code, title, desc, dtype, dval, min_amt, max_d in [
            ("JAIPUR100", "Flat ₹100 Off First Booking", "Valid on bookings above ₹499 across Jaipur demo listings.", "flat", 100, 499, 100),
            ("PINKCITY20", "20% Off Cafes & Dining", "Save up to ₹300 on dining and cafe bookings.", "percent", 20, 399, 300),
            ("WEEKEND15", "15% Off Villas & Stays", "Plan a weekend staycation in Amer or Kukas.", "percent", 15, 2000, 1200),
            ("STUDENT50", "Flat ₹50 Off Movies & Gaming", "Special student-friendly entertainment discount.", "flat", 50, 199, 50),
        ]:
            if not db.query(Coupon).filter(Coupon.code == code).first():
                db.add(Coupon(code=code, title=title, description=desc, discount_type=dtype, discount_value=dval, min_order_amount=min_amt, max_discount=max_d, valid_until=datetime.utcnow() + timedelta(days=90)))

        # 10. Live Deals
        cafe_listings = db.query(Listing).join(Category).filter(Category.slug.in_(["cafes", "restaurants", "gaming-zones", "party-venues", "villas", "salons-and-spas"])).limit(8).all()
        for idx, l in enumerate(cafe_listings):
            orig = max(400, (l.price_max or 800))
            pct = 20 + (idx % 4) * 10
            disc_p = int(round(orig * (1 - pct / 100) / 10) * 10)
            db.add(
                Offer(
                    listing_id=l.id,
                    title=f"{pct}% Off Experience Pass at {l.title.replace(' (Demo)', '')}",
                    description="Limited-time merchant demo offer. Claim coupon to test checkout discount.",
                    original_price=orig,
                    discounted_price=disc_p,
                    discount_percent=pct,
                    coupon_code=f"DEAL{pct}",
                    total_claims_limit=50,
                    claimed_count=8 + idx * 3,
                    expires_at=datetime.utcnow() + timedelta(hours=18 + idx * 9),
                    is_live_deal=True,
                    is_active=True,
                )
            )

        # 11. Platform default settings & sample ad
        if not db.query(PlatformSetting).filter(PlatformSetting.key == "default_commission").first():
            db.add(PlatformSetting(key="default_commission", value_json={"rate_percent": 10.0}))
        if not db.query(Advertisement).first():
            db.add(Advertisement(title="Jaipur Weekend Rooftop Fest (Demo)", placement="homepage_featured", status="active", budget_inr=15000))

        db.commit()
        print(f"SUCCESS: Seeded {db.query(Category).count()} categories, {db.query(City).count()} cities, and {db.query(Listing).count()} Jaipur listings with local AI embeddings!")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
