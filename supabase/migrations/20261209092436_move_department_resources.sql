-- Move only the catalogue entry, never the file or its audience.
grant update (folder_id) on public.department_resources to authenticated;

create policy "Uploader or owner moves department resources"
 on public.department_resources for update to authenticated
 using ((select public.can_use_question_bank()) and
  (owner_id = (select auth.uid()) or (select public.is_approved_owner())))
 with check ((select public.can_use_question_bank()) and
  (owner_id = (select auth.uid()) or (select public.is_approved_owner())));
