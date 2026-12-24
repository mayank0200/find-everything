"""Intent, Hinglish, typo-tolerant query parser for Find Everything."""
import difflib
import re
from typing import Any

JAIPUR_AREAS = [
    "malviya nagar", "mansarovar", "vaishali nagar", "c-scheme", "c scheme",
    "raja park", "jagatpura", "sitapura", "kukas", "amer", "amber",
    "civil lines", "bani park", "tonk road", "mi road", "johari bazaar",
    "bapu bazaar", "jln marg", "gopulpura", "gopalpura", "sodala",
    "shyam nagar", "sindhi camp", "old city", "pink city",
    "pushkar", "ajmer", "udaipur", "jodhpur", "mount abu",
    "ranthambore", "sariska", "alwar", "bhangarh", "neemrana",
]

CATEGORY_KEYWORDS = {
    "cafes": ["cafe", "coffee", "rooftop cafe", "cappuccino", "brew", "bakery", "chai", "aesthetic cafe", "work cafe"],
    "restaurants": ["restaurant", "dinner", "lunch", "food", "dining", "thali", "rajasthani food", "family restaurant", "khana", "eat"],
    "tourist-places": ["tourist", "fort", "palace", "mahal", "museum", "sightseeing", "ghumne", "visit", "attraction", "monument", "hawa mahal", "amer fort", "nahargarh", "jal mahal"],
    "hotels": ["hotel", "stay", "room", "lodging", "haveli", "accommodation", "night stay", "kamra"],
    "resorts": ["resort", "pool resort", "spa resort", "retreat", "kukas resort"],
    "villas": ["villa", "private pool", "farmhouse", "pool villa", "staycation"],
    "movies": ["movie", "cinema", "theatre", "theater", "film", "pvr", "inox", "ticket", "show"],
    "events": ["event", "concert", "standup", "comedy", "workshop", "festival", "live music", "show"],
    "shopping": ["shopping", "mall", "wtp", "clothes", "store", "boutique", "kapde", "buy"],
    "gaming-zones": ["gaming", "arcade", "ps5", "bowling", "vr", "esports", "game zone", "trampoline"],
    "adventure": ["adventure", "zipline", "trek", "safari", "hot air balloon", "atv", "rafting", "outdoor"],
    "travel": ["travel", "weekend trip", "tour", "getaway", "package", "road trip"],
    "nightlife": ["nightlife", "club", "pub", "bar", "lounge", "party", "dj", "cocktail", "late night"],
    "street-food": ["street food", "chaat", "kachori", "lassi", "golgappa", "pav bhaji", "samosa", "local food"],
    "photography-spots": ["photography", "photo", "photoshoot", "instagram", "sunset point", "sunrise", "scenic", "pre wedding"],
    "parks-and-gardens": ["park", "garden", "walk", "jogging", "picnic", "green", "nature"],
    "sports-and-turf": ["turf", "cricket", "football", "badminton", "sports", "box cricket", "pickleball"],
    "education-and-libraries": ["library", "study", "reading room", "coaching", "books", "padhai", "quiet study"],
    "salons-and-spas": ["salon", "spa", "haircut", "grooming", "massage", "facial", "beauty"],
    "gyms-and-fitness": ["gym", "fitness", "yoga", "crossfit", "pilates", "workout", "zumba"],
    "home-services": ["plumber", "electrician", "cleaning", "ac repair", "painter", "carpenter", "home service", "pest control"],
    "electronics-and-repairs": ["laptop", "charger", "phone repair", "mobile", "electronics", "macbook", "lenovo", "repair shop", "computer"],
    "pg-and-rental-properties": ["pg", "hostel", "flat", "rent", "rental", "bhk", "coliving", "student room", "college"],
    "party-venues": ["birthday", "party venue", "banquet", "celebration", "hall", "terrace party", "pool party", "event venue"],
    "transportation": ["taxi", "cab", "bike rental", "scooty", "car rental", "tempo", "bus", "auto", "transport"],
    "local-markets": ["bazaar", "market", "handicraft", "jewelry", "jutti", "bandhani", "johari", "bapu"],
    "coworking-spaces": ["coworking", "workspace", "office", "desk", "meeting room", "remote work", "wifi"],
    "temples-and-heritage": ["temple", "mandir", "heritage", "stepwell", "kund", "darshan", "spiritual", "shrine"],
    "jobs-and-internships": ["job", "internship", "career", "hiring", "work opportunity", "fresher"],
    "pet-services": ["pet", "dog", "cat", "grooming", "boarding", "pet store", "pet cafe"],
}

MOOD_KEYWORDS = {
    "adventurous": ["adventure", "thrill", "trek", "safari", "zipline", "exciting"],
    "date-night": ["romantic", "couple", "date", "anniversary", "candlelight", "rooftop"],
    "friends-hangout": ["friends", "dost", "group", "hangout", "chill", "gang", "squad"],
    "family-outing": ["family", "kids", "parents", "parivar", "bachon"],
    "solo-exploration": ["solo", "alone", "akele", "self", "peaceful"],
    "peaceful-evening": ["peaceful", "calm", "quiet", "relax", "sunset", "shaant", "evening", "shaam"],
    "birthday-celebration": ["birthday", "bday", "party", "celebration", "cake"],
    "study-and-work": ["study", "work", "laptop", "wifi", "padhai", "remote", "library"],
    "shopping-mood": ["shop", "shopping", "buy", "bazaar", "mall", "market"],
    "food-exploration": ["food", "foodie", "taste", "eat", "khana", "street food", "dinner", "brunch"],
}

HINGLISH_REPLACEMENTS = {
    "ke andar": "under",
    "se kam": "under",
    "tak": "under",
    "mein": "in",
    "me ": "in ",
    "ke paas": "near",
    "paas": "near",
    "ghante": "hours",
    "ghanta": "hour",
    "kaha": "where",
    "ghumne": "visit",
    "ghum": "visit",
    "dost": "friends",
    "doston": "friends",
    "log": "people",
    "logo": "people",
    "sasta": "affordable",
    "sasti": "affordable",
    "kamra": "hotel room",
    "khana": "food",
    "shaam": "evening",
    "raat": "late night",
    "subah": "morning",
    "jagah": "places",
    "achha": "best",
    "badiya": "best",
    "padhai": "study",
    "saath": "with",
    "batao": "suggest",
    "dikhao": "show",
}

HEALTHCARE_BLOCKLIST = [
    "hospital", "clinic", "pharmacy", "chemist", "medicine", "doctor",
    "ambulance", "medical", "diagnostic", "pathology", "dentist", "vet",
    "veterinary", "blood bank", "nursing home", "surgeon", "emergency ward",
]

ALL_KNOWN_TERMS = sorted(
    set(
        [kw for kws in CATEGORY_KEYWORDS.values() for kw in kws if " " not in kw]
        + ["jaipur", "rooftop", "budget", "luxury", "affordable", "sunset", "couples", "romantic", "wifi", "parking", "pool", "party", "weekend", "library", "charger", "laptop"]
    )
)


def normalize_hinglish(query: str) -> str:
    q = " " + query.lower().strip() + " "
    for src, dst in HINGLISH_REPLACEMENTS.items():
        q = q.replace(src, dst)
    q = re.sub(r"\s+", " ", q).strip()
    return q


def _typo_correct_tokens(text: str) -> list[str]:
    tokens = re.findall(r"[a-z0-9₹-]+", text.lower())
    corrected = []
    for t in tokens:
        if len(t) >= 5 and t.isalpha() and t not in ALL_KNOWN_TERMS:
            match = difflib.get_close_matches(t, ALL_KNOWN_TERMS, n=1, cutoff=0.82)
            if match:
                corrected.append(match[0])
                continue
        corrected.append(t)
    return corrected


def parse_query_intent(raw_query: str) -> dict[str, Any]:
    original = (raw_query or "").strip()
    if not original:
        return {
            "raw_query": "",
            "normalized_query": "",
            "intent": "browse",
            "categories": [],
            "moods": [],
            "areas": [],
            "budget_max": None,
            "people_count": None,
            "duration_mins": None,
            "near_me": False,
            "time_of_day": None,
            "amenities": [],
            "keywords": [],
            "is_healthcare_excluded": False,
        }

    norm = normalize_hinglish(original)
    tokens = _typo_correct_tokens(norm)
    corrected_text = " ".join(tokens)

    # Check excluded healthcare categories
    is_excluded = any(re.search(rf"\b{re.escape(term)}\b", norm) for term in HEALTHCARE_BLOCKLIST)

    # Extract budget
    budget_max = None
    budget_patterns = [
        r"(?:under|below|less than|within|max|budget|have|rs\.?|inr|₹)\s*[₹rs\.\s]*(\d[\d,]*)",
        r"(\d[\d,]*)\s*(?:₹|rs|rupees|inr)?\s*(?:under|max|budget|ke andar)",
        r"₹\s*(\d[\d,]*)",
    ]
    for pat in budget_patterns:
        m = re.search(pat, norm)
        if m:
            val = int(m.group(1).replace(",", ""))
            if 50 <= val <= 500000:
                budget_max = val
                break
    if "free" in tokens:
        budget_max = 0

    # Extract people count
    people_count = None
    word_nums = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "ten": 10, "couple": 2, "couples": 2, "solo": 1}
    m_ppl = re.search(r"(\d+)\s*(?:people|persons|guests|friends|log|pax|members)", norm)
    if m_ppl:
        people_count = int(m_ppl.group(1))
    else:
        for w, n in word_nums.items():
            if re.search(rf"\b{w}\b", norm):
                if w in ("couple", "couples", "solo") or "people" in norm or "person" in norm or "guest" in norm:
                    people_count = n
                    break

    # Extract duration
    duration_mins = None
    m_hr = re.search(r"(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|hrs|ghanta|ghante)", norm)
    if m_hr:
        duration_mins = int(float(m_hr.group(1)) * 60)
    m_min = re.search(r"(\d+)\s*(?:min|mins|minute|minutes)", norm)
    if m_min:
        duration_mins = int(m_min.group(1))

    # Extract areas
    areas = []
    for area in JAIPUR_AREAS:
        if area in norm:
            canonical = "c-scheme" if area == "c scheme" else ("amber" if area == "amer" else area)
            if canonical not in areas:
                areas.append(canonical)

    # Extract categories
    cat_scores: dict[str, int] = {}
    for slug, kws in CATEGORY_KEYWORDS.items():
        score = 0
        for kw in kws:
            if kw in norm or kw in corrected_text:
                score += 2 if " " in kw else 1
        if score > 0:
            cat_scores[slug] = score
    categories = [k for k, _ in sorted(cat_scores.items(), key=lambda x: -x[1])[:3]]

    # Extract moods
    moods = []
    for mood, kws in MOOD_KEYWORDS.items():
        if any(kw in norm or kw in corrected_text for kw in kws):
            moods.append(mood)

    # Time of day
    time_of_day = None
    for tod in ["morning", "afternoon", "evening", "sunset", "night", "late night"]:
        if tod in norm:
            time_of_day = tod
            break

    # Amenities
    amenities = []
    amenity_map = {
        "wifi": ["wifi", "wi-fi", "internet"],
        "parking": ["parking", "valet"],
        "ac": ["ac", "air conditioning", "air conditioned"],
        "outdoor-seating": ["outdoor", "rooftop", "terrace", "garden seating"],
        "pet-friendly": ["pet friendly", "pets allowed", "dog friendly"],
        "couple-friendly": ["couple", "romantic", "date"],
        "family-friendly": ["family", "kids"],
        "pool": ["pool", "swimming"],
        "music": ["music", "dj", "live band"],
        "student-discount": ["student"],
    }
    for slug, kws in amenity_map.items():
        if any(kw in norm for kw in kws):
            amenities.append(slug)

    near_me = any(p in norm for p in ["near me", "nearby", "closest", "around me", "mere paas", "near"])

    # Determine intent
    intent = "discover"
    if any(p in norm for p in ["plan", "itinerary", "trip", "day plan", "evening in", "weekend"]):
        intent = "plan_trip"
    elif any(p in norm for p in ["compare", "vs", "versus", "better"]):
        intent = "compare"
    elif any(p in norm for p in ["deal", "offer", "discount", "coupon", "cheapest"]):
        intent = "find_deal"
    elif any(p in norm for p in ["available", "stock", "charger", "shop"]):
        intent = "product_finder"
    elif "surprise" in norm:
        intent = "surprise_me"
    elif "halfway" in norm:
        intent = "meet_halfway"
    elif duration_mins is not None:
        intent = "timefit"

    stop_words = {
        "the", "a", "an", "in", "on", "at", "for", "of", "to", "with", "and", "or",
        "is", "are", "best", "top", "good", "jaipur", "under", "below", "near", "me",
        "i", "have", "can", "where", "show", "find", "suggest", "need", "want", "my",
        "from", "within", "people", "person", "two", "rs", "inr", "budget", "plan",
    }
    keywords = [t for t in tokens if len(t) >= 3 and t not in stop_words and not t.isdigit()][:10]

    return {
        "raw_query": original,
        "normalized_query": corrected_text,
        "intent": intent,
        "categories": categories,
        "moods": moods,
        "areas": areas,
        "budget_max": budget_max,
        "people_count": people_count,
        "duration_mins": duration_mins,
        "near_me": near_me,
        "time_of_day": time_of_day,
        "amenities": amenities,
        "keywords": keywords,
        "is_healthcare_excluded": is_excluded,
    }
