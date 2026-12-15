CREATE OR REPLACE FUNCTION public.create_username_identity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE handle text := nullif(lower(trim(NEW.raw_user_meta_data->>'username')),'');
BEGIN
 IF handle IS NOT NULL AND handle !~ '^[a-z0-9_.-]{3,24}$' THEN RAISE EXCEPTION 'Invalid username'; END IF;
 INSERT INTO public.profiles(id,username) VALUES(NEW.id,handle);
 INSERT INTO public.viewer_profiles(id,user_id,name,avatar_url) VALUES(NEW.id,NEW.id,'','');
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.create_username_identity() FROM PUBLIC, anon, authenticated;
CREATE INDEX party_messages_party_created_idx ON public.party_messages(party_id,created_at);
CREATE INDEX party_members_user_party_idx ON public.party_members(user_id,party_id);
CREATE INDEX watch_parties_host_idx ON public.watch_parties(host_id);
CREATE INDEX watch_progress_user_idx ON public.watch_progress(user_id,updated_at DESC);
CREATE INDEX saved_parties_user_idx ON public.saved_parties(user_id,created_at DESC);
ALTER POLICY "own profiles" ON public.viewer_profiles USING ((select auth.uid())=user_id) WITH CHECK ((select auth.uid())=user_id);
ALTER POLICY "own progress" ON public.watch_progress USING ((select auth.uid())=user_id AND EXISTS(SELECT 1 FROM public.viewer_profiles p WHERE p.id=profile_id AND p.user_id=(select auth.uid()))) WITH CHECK ((select auth.uid())=user_id AND EXISTS(SELECT 1 FROM public.viewer_profiles p WHERE p.id=profile_id AND p.user_id=(select auth.uid())));
ALTER POLICY "see parties" ON public.watch_parties USING (host_id=(select auth.uid()) OR NOT is_private OR id IN (SELECT party_id FROM public.party_members WHERE user_id=(select auth.uid())));
ALTER POLICY "host creates" ON public.watch_parties WITH CHECK(host_id=(select auth.uid()));
ALTER POLICY "host updates" ON public.watch_parties USING(host_id=(select auth.uid())) WITH CHECK(host_id=(select auth.uid()));
ALTER POLICY "host deletes" ON public.watch_parties USING(host_id=(select auth.uid()));
ALTER POLICY "own membership read" ON public.party_members USING(user_id=(select auth.uid()));
ALTER POLICY "join public" ON public.party_members WITH CHECK(user_id=(select auth.uid()) AND public.can_see_party(party_id));
ALTER POLICY "leave" ON public.party_members USING(user_id=(select auth.uid()));
ALTER POLICY "send chat" ON public.party_messages WITH CHECK(user_id=(select auth.uid()) AND public.can_see_party(party_id));
ALTER POLICY "own saved parties" ON public.saved_parties USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
ALTER POLICY "read own username" ON public.profiles USING(id=(select auth.uid()));
ALTER POLICY "read own roles" ON public.user_roles USING(user_id=(select auth.uid()));