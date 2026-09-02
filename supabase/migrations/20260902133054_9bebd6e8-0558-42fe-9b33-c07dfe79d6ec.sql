REVOKE ALL ON FUNCTION public.enforce_restricted_terms() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unaccent_lower(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;