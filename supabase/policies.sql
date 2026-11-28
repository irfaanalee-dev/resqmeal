BEGIN;

-- 1. HELPER FUNCTIONS

-- Get current user's role
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid();
$$;


-- Check whether current user can view a claim
CREATE OR REPLACE FUNCTION public.can_view_claim(p_claim_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.claims c
        JOIN public.donations d
            ON d.id = c.donation_id
        WHERE c.id = p_claim_id
        AND (
            d.donor_id = auth.uid()
            OR c.ngo_id = auth.uid()
            OR (
                public.current_user_role() = 'volunteer'
                AND c.status = 'claimed'
                AND d.pickup_deadline > NOW()
            )
            OR EXISTS (
                SELECT 1
                FROM public.deliveries dl
                WHERE dl.claim_id = c.id
                AND dl.volunteer_id = auth.uid()
            )
        )
    );
$$;


-- Check whether current user can view a donation
CREATE OR REPLACE FUNCTION public.can_view_donation(p_donation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.donations d
        WHERE d.id = p_donation_id
        AND (
            d.donor_id = auth.uid()
            OR (
                public.current_user_role() = 'ngo'
                AND d.status = 'available'
                AND d.remaining_quantity > 0
                AND d.pickup_deadline > NOW()
            )
            OR EXISTS (
                SELECT 1
                FROM public.claims c
                WHERE c.donation_id = d.id
                AND public.can_view_claim(c.id)
            )
        )
    );
$$;


-- 2. FUNCTION PERMISSIONS

REVOKE ALL ON FUNCTION public.current_user_role()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.can_view_claim(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.can_view_donation(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.current_user_role()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.can_view_claim(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.can_view_donation(UUID)
TO authenticated;


-- 3. PROFILE POLICIES

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid());


CREATE POLICY "Users can create own profile"
ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (
    id = auth.uid()
    AND verification_status = 'unverified'
    AND (
        (role = 'donor' AND donor_type IS NOT NULL)
        OR
        (role IN ('ngo', 'volunteer') AND donor_type IS NULL)
    )
);


CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());


-- 4. DONATION POLICIES

CREATE POLICY "Users can view permitted donations"
ON public.donations
FOR SELECT TO authenticated
USING (public.can_view_donation(id));


-- 5. CLAIM POLICIES

CREATE POLICY "Users can view permitted claims"
ON public.claims
FOR SELECT TO authenticated
USING (public.can_view_claim(id));


-- 6. DELIVERY POLICIES

CREATE POLICY "Participants can view deliveries"
ON public.deliveries
FOR SELECT TO authenticated
USING (
    volunteer_id = auth.uid()
    OR EXISTS (
        SELECT 1
        FROM public.claims c
        JOIN public.donations d
            ON d.id = c.donation_id
        WHERE c.id = deliveries.claim_id
        AND (
            c.ngo_id = auth.uid()
            OR d.donor_id = auth.uid()
        )
    )
);


-- 7. NOTIFICATION POLICIES

CREATE POLICY "Users can view own notifications"
ON public.notifications
FOR SELECT TO authenticated
USING (user_id = auth.uid());


CREATE POLICY "Users can update own notifications"
ON public.notifications
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());


-- 8. TABLE PERMISSIONS

GRANT SELECT ON
    public.profiles,
    public.donations,
    public.claims,
    public.deliveries,
    public.notifications
TO authenticated;


-- Allow profile creation
GRANT INSERT (
    id, name, role, donor_type,
    phone, address, latitude, longitude
)
ON public.profiles TO authenticated;


-- Allow only safe profile updates
GRANT UPDATE (
    name, phone, address,
    latitude, longitude
)
ON public.profiles TO authenticated;


-- Allow marking notifications as read
GRANT UPDATE (is_read)
ON public.notifications TO authenticated;

COMMIT;