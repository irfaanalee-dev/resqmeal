BEGIN;

-- 1. POST DONATION

CREATE OR REPLACE FUNCTION public.post_donation(
    p_food_name TEXT,
    p_food_category TEXT,
    p_quantity NUMERIC,
    p_quantity_unit TEXT,
    p_packaging_type TEXT,
    p_prepared_at TIMESTAMPTZ,
    p_pickup_deadline TIMESTAMPTZ,
    p_pickup_address TEXT,
    p_safety_declaration BOOLEAN,
    p_description TEXT DEFAULT NULL,
    p_packaging_fee NUMERIC DEFAULT 0,
    p_storage_details TEXT DEFAULT NULL,
    p_allergens TEXT DEFAULT NULL,
    p_latitude DOUBLE PRECISION DEFAULT NULL,
    p_longitude DOUBLE PRECISION DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_donation_id UUID;
BEGIN

    -- Check donor role
    IF public.current_user_role() IS DISTINCT FROM 'donor' THEN
        RAISE EXCEPTION 'Only donors can post food';
    END IF;

    -- Validate food name and address
    IF NULLIF(TRIM(p_food_name), '') IS NULL
       OR NULLIF(TRIM(p_pickup_address), '') IS NULL THEN
        RAISE EXCEPTION 'Food name and pickup address are required';
    END IF;

    -- Validate quantity
    IF p_quantity IS NULL OR p_quantity <= 0
       OR p_quantity::TEXT IN ('NaN', 'Infinity', '-Infinity') THEN
        RAISE EXCEPTION 'Invalid quantity';
    END IF;

    -- Validate preparation time
    IF p_prepared_at IS NULL OR p_prepared_at > NOW() THEN
        RAISE EXCEPTION 'Invalid preparation time';
    END IF;

    -- Validate deadline
    IF p_pickup_deadline IS NULL OR p_pickup_deadline <= NOW() THEN
        RAISE EXCEPTION 'Pickup deadline must be in the future';
    END IF;

    -- Validate food safety
    IF p_safety_declaration IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Food safety declaration is required';
    END IF;

    -- Insert donation
    INSERT INTO public.donations (
        donor_id,
        food_name,
        description,
        food_category,
        quantity,
        remaining_quantity,
        quantity_unit,
        packaging_type,
        packaging_fee,
        prepared_at,
        pickup_deadline,
        storage_details,
        allergens,
        safety_declaration,
        pickup_address,
        latitude,
        longitude
    )
    VALUES (
        auth.uid(),
        p_food_name,
        p_description,
        p_food_category,
        p_quantity,
        p_quantity,
        p_quantity_unit,
        p_packaging_type,
        p_packaging_fee,
        p_prepared_at,
        p_pickup_deadline,
        p_storage_details,
        p_allergens,
        p_safety_declaration,
        p_pickup_address,
        p_latitude,
        p_longitude
    )
    RETURNING id INTO v_donation_id;

    RETURN v_donation_id;

END;
$$;


-- 2. CLAIM DONATION (FULL QUANTITY)

CREATE OR REPLACE FUNCTION public.claim_donation(
    p_donation_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_donation public.donations%ROWTYPE;
    v_claim_id UUID;
BEGIN

    -- Check NGO role
    IF public.current_user_role() IS DISTINCT FROM 'ngo' THEN
        RAISE EXCEPTION 'Only NGOs can claim food';
    END IF;

    -- Lock donation row
    SELECT *
    INTO v_donation
    FROM public.donations
    WHERE id = p_donation_id
    FOR UPDATE;

    -- Check donation existence
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Donation not found';
    END IF;

    -- Check availability
    IF v_donation.status <> 'available' THEN
        RAISE EXCEPTION 'Donation is not available';
    END IF;

    -- Check deadline
    IF v_donation.pickup_deadline <= clock_timestamp() THEN
        RAISE EXCEPTION 'Donation has expired';
    END IF;

    -- Check remaining quantity
    IF v_donation.remaining_quantity <= 0 THEN
        RAISE EXCEPTION 'No food remaining';
    END IF;

    -- Create claim for full remaining quantity
    INSERT INTO public.claims (
        donation_id,
        ngo_id,
        claimed_quantity
    )
    VALUES (
        p_donation_id,
        auth.uid(),
        v_donation.remaining_quantity
    )
    RETURNING id INTO v_claim_id;

    -- Update donation availability
    UPDATE public.donations
    SET remaining_quantity = 0,
        status = 'fully_claimed'
    WHERE id = p_donation_id;

    -- Notify donor
    INSERT INTO public.notifications (
        user_id,
        message
    )
    VALUES (
        v_donation.donor_id,
        'Your donation of ' ||
        v_donation.food_name ||
        ' has been claimed by an NGO.'
    );

    RETURN v_claim_id;

END;
$$;


-- 3. FUNCTION PERMISSIONS

REVOKE ALL ON FUNCTION public.post_donation(
    TEXT, TEXT, NUMERIC, TEXT, TEXT,
    TIMESTAMPTZ, TIMESTAMPTZ, TEXT, BOOLEAN,
    TEXT, NUMERIC, TEXT, TEXT,
    DOUBLE PRECISION, DOUBLE PRECISION
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.post_donation(
    TEXT, TEXT, NUMERIC, TEXT, TEXT,
    TIMESTAMPTZ, TIMESTAMPTZ, TEXT, BOOLEAN,
    TEXT, NUMERIC, TEXT, TEXT,
    DOUBLE PRECISION, DOUBLE PRECISION
)
TO authenticated;


REVOKE ALL ON FUNCTION public.claim_donation(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_donation(UUID)
TO authenticated;

COMMIT;


BEGIN;

-- 4. ACCEPT PICKUP

CREATE OR REPLACE FUNCTION public.accept_pickup(
    p_claim_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_claim public.claims%ROWTYPE;
    v_donation public.donations%ROWTYPE;
    v_delivery_id UUID;
BEGIN

    IF public.current_user_role() IS DISTINCT FROM 'volunteer' THEN
        RAISE EXCEPTION 'Only volunteers can accept pickups';
    END IF;

    SELECT *
    INTO v_claim
    FROM public.claims
    WHERE id = p_claim_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Claim not found';
    END IF;

    IF v_claim.status <> 'claimed' THEN
        RAISE EXCEPTION 'Pickup is not available';
    END IF;

    SELECT *
    INTO v_donation
    FROM public.donations
    WHERE id = v_claim.donation_id;

    IF v_donation.pickup_deadline <= clock_timestamp()
       OR v_donation.status IN ('expired', 'cancelled') THEN
        RAISE EXCEPTION 'Donation is no longer available';
    END IF;

    INSERT INTO public.deliveries (
        claim_id,
        volunteer_id
    )
    VALUES (
        p_claim_id,
        auth.uid()
    )
    RETURNING id INTO v_delivery_id;

    UPDATE public.claims
    SET status = 'assigned'
    WHERE id = p_claim_id;

    INSERT INTO public.notifications (user_id, message)
    VALUES
        (v_claim.ngo_id, 'A volunteer has accepted your pickup.'),
        (v_donation.donor_id, 'A volunteer has been assigned to your donation.');

    RETURN v_delivery_id;

END;
$$;


-- 5. MARK FOOD AS PICKED UP

CREATE OR REPLACE FUNCTION public.mark_picked_up(
    p_delivery_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_delivery public.deliveries%ROWTYPE;
    v_claim public.claims%ROWTYPE;
    v_donation public.donations%ROWTYPE;
BEGIN

    IF public.current_user_role() IS DISTINCT FROM 'volunteer' THEN
        RAISE EXCEPTION 'Only volunteers can confirm pickup';
    END IF;

    SELECT *
    INTO v_delivery
    FROM public.deliveries
    WHERE id = p_delivery_id
    AND volunteer_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery not found or unauthorized';
    END IF;

    SELECT *
    INTO v_claim
    FROM public.claims
    WHERE id = v_delivery.claim_id
    FOR UPDATE;

    IF v_claim.status <> 'assigned' THEN
        RAISE EXCEPTION 'Invalid pickup status';
    END IF;

    SELECT *
    INTO v_donation
    FROM public.donations
    WHERE id = v_claim.donation_id;

    IF v_donation.pickup_deadline <= clock_timestamp()
       OR v_donation.status IN ('expired', 'cancelled') THEN
        RAISE EXCEPTION 'Pickup is no longer permitted';
    END IF;

    UPDATE public.deliveries
    SET picked_up_at = NOW()
    WHERE id = p_delivery_id;

    UPDATE public.claims
    SET status = 'picked_up'
    WHERE id = v_claim.id;

    INSERT INTO public.notifications (user_id, message)
    VALUES
        (v_claim.ngo_id, 'Your food has been picked up.'),
        (v_donation.donor_id, 'Your donated food has been collected.');

END;
$$;


-- 6. MARK FOOD AS DELIVERED

CREATE OR REPLACE FUNCTION public.mark_delivered(
    p_delivery_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_delivery public.deliveries%ROWTYPE;
    v_claim public.claims%ROWTYPE;
BEGIN

    IF public.current_user_role() IS DISTINCT FROM 'volunteer' THEN
        RAISE EXCEPTION 'Only volunteers can mark deliveries';
    END IF;

    SELECT *
    INTO v_delivery
    FROM public.deliveries
    WHERE id = p_delivery_id
    AND volunteer_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery not found or unauthorized';
    END IF;

    SELECT *
    INTO v_claim
    FROM public.claims
    WHERE id = v_delivery.claim_id
    FOR UPDATE;

    IF v_claim.status <> 'picked_up' THEN
        RAISE EXCEPTION 'Food must be picked up first';
    END IF;

    UPDATE public.deliveries
    SET delivered_at = NOW()
    WHERE id = p_delivery_id;

    UPDATE public.claims
    SET status = 'delivered'
    WHERE id = v_claim.id;

    INSERT INTO public.notifications (user_id, message)
    VALUES (
        v_claim.ngo_id,
        'Food has been delivered. Please confirm receipt.'
    );

END;
$$;


-- 7. NGO CONFIRMS DELIVERY

CREATE OR REPLACE FUNCTION public.confirm_delivery(
    p_delivery_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_delivery public.deliveries%ROWTYPE;
    v_claim public.claims%ROWTYPE;
    v_donor_id UUID;
BEGIN

    IF public.current_user_role() IS DISTINCT FROM 'ngo' THEN
        RAISE EXCEPTION 'Only NGOs can confirm receipt';
    END IF;

    SELECT *
    INTO v_delivery
    FROM public.deliveries
    WHERE id = p_delivery_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery not found';
    END IF;

    SELECT *
    INTO v_claim
    FROM public.claims
    WHERE id = v_delivery.claim_id
    AND ngo_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Unauthorized confirmation';
    END IF;

    IF v_claim.status <> 'delivered' THEN
        RAISE EXCEPTION 'Food has not been delivered';
    END IF;

    SELECT donor_id
    INTO v_donor_id
    FROM public.donations
    WHERE id = v_claim.donation_id;

    UPDATE public.deliveries
    SET confirmed_at = NOW()
    WHERE id = p_delivery_id;

    UPDATE public.claims
    SET status = 'confirmed'
    WHERE id = v_claim.id;

    INSERT INTO public.notifications (user_id, message)
    VALUES
        (v_donor_id, 'Your donation was successfully received by the NGO.'),
        (v_delivery.volunteer_id, 'The NGO has confirmed your delivery.');

END;
$$;


-- 8. FUNCTION PERMISSIONS

REVOKE ALL ON FUNCTION
    public.accept_pickup(UUID),
    public.mark_picked_up(UUID),
    public.mark_delivered(UUID),
    public.confirm_delivery(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.accept_pickup(UUID),
    public.mark_picked_up(UUID),
    public.mark_delivered(UUID),
    public.confirm_delivery(UUID)
TO authenticated;

COMMIT;

-- 9. GET DELIVERY CONTACTS

DROP FUNCTION IF EXISTS public.get_delivery_contacts(UUID);

CREATE OR REPLACE FUNCTION public.get_delivery_contacts(
    p_delivery_id UUID
)
RETURNS TABLE (
    donor_name TEXT,
    donor_phone TEXT,
    ngo_name TEXT,
    ngo_phone TEXT,
    ngo_address TEXT,
    ngo_latitude DOUBLE PRECISION,
    ngo_longitude DOUBLE PRECISION
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    RETURN QUERY
    SELECT
        dp.name,
        dp.phone,
        np.name,
        np.phone,
        np.address,
        np.latitude,
        np.longitude
    FROM public.deliveries dv
    JOIN public.claims c
        ON c.id = dv.claim_id
    JOIN public.donations d
        ON d.id = c.donation_id
    JOIN public.profiles dp
        ON dp.id = d.donor_id
    JOIN public.profiles np
        ON np.id = c.ngo_id
    WHERE dv.id = p_delivery_id
      AND dv.volunteer_id = auth.uid()
      AND c.status IN ('assigned', 'picked_up', 'delivered');

END;
$function$;

REVOKE ALL ON FUNCTION public.get_delivery_contacts(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_delivery_contacts(UUID)
TO authenticated;


-- 10. GET IMPACT STATISTICS

CREATE OR REPLACE FUNCTION public.get_impact_stats()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT jsonb_build_object(

    'total_donations',
    (SELECT COUNT(*) FROM public.donations),

    'successful_rescues',
    (SELECT COUNT(*) FROM public.claims
     WHERE status = 'confirmed'),

    'food_rescued_kg',
    (SELECT COALESCE(SUM(c.claimed_quantity), 0)
     FROM public.claims c
     JOIN public.donations d
       ON d.id = c.donation_id
     WHERE c.status = 'confirmed'
       AND d.quantity_unit = 'kg'),

    'servings_rescued',
    (SELECT COALESCE(SUM(c.claimed_quantity), 0)
     FROM public.claims c
     JOIN public.donations d
       ON d.id = c.donation_id
     WHERE c.status = 'confirmed'
       AND d.quantity_unit = 'servings'),

    'active_rescues',
    (SELECT COUNT(*) FROM public.claims
     WHERE status IN (
       'claimed', 'assigned', 'picked_up', 'delivered'
     )),

    'success_rate',
    (SELECT COALESCE(
       ROUND(
         100.0 * COUNT(*) FILTER (
           WHERE status = 'confirmed'
         ) / NULLIF(COUNT(*), 0), 2
       ), 0)
     FROM public.claims)

  );
$function$;

REVOKE ALL ON FUNCTION public.get_impact_stats()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_impact_stats()
TO authenticated;


-- 11. PUBLIC IMPACT STATISTICS FOR HOMEPAGE

CREATE OR REPLACE FUNCTION public.get_public_impact_stats()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT jsonb_build_object(
    'total_donations', stats->'total_donations',
    'successful_rescues', stats->'successful_rescues',
    'food_rescued_kg', stats->'food_rescued_kg',
    'servings_rescued', stats->'servings_rescued'
  )
  FROM (
    SELECT public.get_impact_stats() AS stats
  ) AS impact;
$function$;

REVOKE ALL ON FUNCTION public.get_public_impact_stats()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_public_impact_stats()
TO anon, authenticated;