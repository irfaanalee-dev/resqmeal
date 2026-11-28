-- 1. PROFILES

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (
        role IN ('donor', 'ngo', 'volunteer')
    ),
    donor_type TEXT CHECK (
        donor_type IN (
            'hotel', 'restaurant', 'catering',
            'marriage_hall', 'canteen',
            'bakery', 'individual'
        )
    ),
    phone TEXT,
    address TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    verification_status TEXT NOT NULL DEFAULT 'unverified'
        CHECK (verification_status IN ('unverified', 'verified')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. DONATIONS

CREATE TABLE public.donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID NOT NULL REFERENCES public.profiles(id),
    food_name TEXT NOT NULL,
    description TEXT,

    food_category TEXT NOT NULL CHECK (
        food_category IN ('veg', 'non_veg')
    ),

    quantity NUMERIC NOT NULL CHECK (quantity > 0),
    remaining_quantity NUMERIC NOT NULL
        CHECK (remaining_quantity >= 0),

    quantity_unit TEXT NOT NULL CHECK (
        quantity_unit IN ('kg', 'servings')
    ),

    packaging_type TEXT NOT NULL CHECK (
        packaging_type IN ('packed', 'unpacked')
    ),

    packaging_fee NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (packaging_fee >= 0),

    allow_partial_claim BOOLEAN NOT NULL DEFAULT FALSE,

    prepared_at TIMESTAMPTZ NOT NULL,
    pickup_deadline TIMESTAMPTZ NOT NULL,

    storage_details TEXT,
    allergens TEXT,

    safety_declaration BOOLEAN NOT NULL
        CHECK (safety_declaration = TRUE),

    pickup_address TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    photo_url TEXT,

    status TEXT NOT NULL DEFAULT 'available'
        CHECK (
            status IN (
                'available', 'fully_claimed',
                'expired', 'cancelled'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (pickup_deadline > prepared_at),
    CHECK (remaining_quantity <= quantity),

    CHECK (
        quantity_unit = 'kg'
        OR (
            quantity = TRUNC(quantity)
            AND remaining_quantity = TRUNC(remaining_quantity)
        )
    ),

    CHECK (
        packaging_type = 'packed'
        OR packaging_fee = 0
    )
);


-- 3. CLAIMS

CREATE TABLE public.claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    donation_id UUID NOT NULL
        REFERENCES public.donations(id),

    ngo_id UUID NOT NULL
        REFERENCES public.profiles(id),

    claimed_quantity NUMERIC NOT NULL
        CHECK (claimed_quantity > 0),

    status TEXT NOT NULL DEFAULT 'claimed'
        CHECK (
            status IN (
                'claimed', 'assigned', 'picked_up',
                'delivered', 'confirmed', 'cancelled'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 4. DELIVERIES

CREATE TABLE public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    claim_id UUID NOT NULL UNIQUE
        REFERENCES public.claims(id),

    volunteer_id UUID NOT NULL
        REFERENCES public.profiles(id),

    picked_up_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 5. NOTIFICATIONS

CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,

    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 6. INDEXES

CREATE INDEX ON public.donations (status, pickup_deadline);
CREATE INDEX ON public.donations (donor_id);
CREATE INDEX ON public.claims (donation_id);
CREATE INDEX ON public.claims (ngo_id);
CREATE INDEX ON public.deliveries (volunteer_id);
CREATE INDEX ON public.notifications (user_id, is_read);


-- 7. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;


-- 8. RESTRICT ACCESS UNTIL POLICIES ARE CONFIGURED

REVOKE ALL ON TABLE
    public.profiles,
    public.donations,
    public.claims,
    public.deliveries,
    public.notifications
FROM PUBLIC, anon, authenticated;