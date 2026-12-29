-- Protege links de retomada de cotação e restringe alterações nas notificações do CRM
-- Aplicada no Lovable Cloud pela extensão, com autorização do usuário.
-- Registrada por GeckoAI em 2026-12-29T14:00:08.197Z

REVOKE UPDATE ON TABLE public.crm_notifications FROM PUBLIC, anon, authenticated;
REVOKE UPDATE (id, user_id, customer_id, title, message, type, read, created_at) ON TABLE public.crm_notifications FROM PUBLIC, anon, authenticated;
GRANT UPDATE (read) ON TABLE public.crm_notifications TO authenticated;
ALTER POLICY "Users can update their notifications" ON public.crm_notifications TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
