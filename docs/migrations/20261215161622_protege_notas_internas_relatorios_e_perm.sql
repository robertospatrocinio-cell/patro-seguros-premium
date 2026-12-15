-- Protege notas internas, relatórios e permissões e valida indicações no servidor
-- Aplicada no Lovable Cloud pela extensão, com autorização do usuário.
-- Registrada por GeckoAI em 2026-12-15T19:16:22.344Z

ALTER POLICY "Anyone can create referrals" ON public.referrals TO service_role WITH CHECK (true);
REVOKE INSERT ON public.referrals FROM anon;
ALTER POLICY "Service role can insert leads" ON public.leads TO service_role WITH CHECK (true);
ALTER POLICY "Service role can insert partial quotes" ON public.partial_quotes TO service_role WITH CHECK (true);
ALTER POLICY "Service role can update partial quotes" ON public.partial_quotes TO service_role USING (true) WITH CHECK (true);
ALTER POLICY "Service role can insert customer responsible history" ON public.customer_responsible_history TO service_role WITH CHECK (true);
ALTER POLICY "Service role can update customer responsible history" ON public.customer_responsible_history TO service_role USING (true) WITH CHECK (true);
ALTER POLICY "Service role can delete customer responsible history" ON public.customer_responsible_history TO service_role USING (true);
ALTER FUNCTION public.get_web_vitals_correlation(integer,text) SECURITY INVOKER;
ALTER FUNCTION public.get_web_vitals_timeseries(text,text,text,integer) SECURITY INVOKER;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = _user_id AND ur.role = _role AND (_user_id = (select auth.uid()) OR (select auth.jwt()->>'role') = 'service_role' OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = (select auth.uid()) AND a.role = 'admin'::public.app_role)))
$$;
REVOKE SELECT ON public.content_overrides, public.breadcrumb_overrides FROM PUBLIC, anon, authenticated;
REVOKE SELECT (notes,updated_by) ON public.breadcrumb_overrides FROM PUBLIC, anon, authenticated;
REVOKE SELECT (notes,updated_by) ON public.content_overrides FROM PUBLIC, anon, authenticated;
GRANT SELECT (slug,category_label,category_href,pillar_label,pillar_href,created_at,updated_at) ON public.breadcrumb_overrides TO anon,authenticated;
GRANT SELECT (id,scope,slug,title,summary,intro,body,faqs,published,created_at,updated_at) ON public.content_overrides TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.admin_breadcrumb_rows() RETURNS SETOF public.breadcrumb_overrides LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT b.* FROM public.breadcrumb_overrides b WHERE (select public.has_role(auth.uid(),'admin'::public.app_role)) ORDER BY b.slug
$$;
REVOKE EXECUTE ON FUNCTION public.admin_breadcrumb_rows() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_breadcrumb_rows() TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_save_breadcrumb(p_slug text,p_category_label text,p_category_href text,p_pillar_label text,p_pillar_href text,p_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito' USING ERRCODE='42501'; END IF;
 INSERT INTO public.breadcrumb_overrides(slug,category_label,category_href,pillar_label,pillar_href,notes,updated_by) VALUES(p_slug,p_category_label,p_category_href,p_pillar_label,p_pillar_href,p_notes,auth.uid()) ON CONFLICT (slug) DO UPDATE SET category_label=excluded.category_label,category_href=excluded.category_href,pillar_label=excluded.pillar_label,pillar_href=excluded.pillar_href,notes=excluded.notes,updated_by=excluded.updated_by,updated_at=now();
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_save_breadcrumb(text,text,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_breadcrumb(text,text,text,text,text,text) TO authenticated;
DO $$ DECLARE item record; BEGIN
 FOR item IN SELECT c.relname FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND c.relowner='postgres'::regrole LOOP
 EXECUTE format('REVOKE TRUNCATE, TRIGGER, REFERENCES ON public.%I FROM anon,authenticated',item.relname);
 END LOOP;
 FOR item IN SELECT p.oid::regprocedure AS fn FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND (p.proname='http' OR p.proname LIKE 'http\_%') AND has_function_privilege(current_user,p.oid,'EXECUTE WITH GRANT OPTION') LOOP
 EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC,anon,authenticated',item.fn);
 END LOOP;
END $$;
NOTIFY pgrst, 'reload schema';
