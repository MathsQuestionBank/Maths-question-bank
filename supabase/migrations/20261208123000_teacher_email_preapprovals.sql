-- Advance approval is an owner-only, one-use grant for verification of an
-- exact email address. It neither sends an invite nor creates an account.
begin;
create table public.teacher_email_preapprovals (
 email text primary key check (
  email = lower(btrim(email)) and length(email) between 3 and 254
  and email ~ '^[^@[:space:],;]+@[^@[:space:],;]+\.[^@[:space:],;]+$'
 ),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '30 days')
);
alter table public.teacher_email_preapprovals enable row level security;
revoke all on public.teacher_email_preapprovals from public,anon,authenticated;
grant select,delete on public.teacher_email_preapprovals to authenticated;
create policy "Owner can see unused staff preapprovals" on public.teacher_email_preapprovals
 for select to authenticated using ((select public.is_approved_owner()));
create policy "Owner can cancel unused staff preapprovals" on public.teacher_email_preapprovals
 for delete to authenticated using ((select public.is_approved_owner()));

create function public.preapprove_teacher_emails(p_emails text[])
returns integer language plpgsql security definer set search_path='' as $$
declare added integer;
begin
 if auth.uid() is null or public.is_approved_owner() is distinct from true then
  raise exception 'Owner permission required' using errcode='42501';
 end if;
 if p_emails is null or cardinality(p_emails) not between 1 and 100 then
  raise exception 'Enter between 1 and 100 teacher email addresses.';
 end if;
 if exists(select 1 from unnest(p_emails) as v(email) where v.email is null or length(btrim(v.email)) not between 3 and 254
  or btrim(v.email) !~ '^[^@[:space:],;]+@[^@[:space:],;]+\.[^@[:space:],;]+$') then
  raise exception 'One or more email addresses are invalid. No addresses were added.';
 end if;
 -- Existing accounts (including disabled accounts) are handled explicitly
 -- by the existing approval path; a pending grant cannot re-enable them.
 if exists(select 1 from unnest(p_emails) as v(email)
  join auth.users u on lower(btrim(u.email))=lower(btrim(v.email))) then
  raise exception 'An address is already registered. Manage that account below and submit only new addresses here.';
 end if;
 insert into public.teacher_email_preapprovals(email)
 select distinct lower(btrim(v.email)) from unnest(p_emails) as v(email)
 on conflict(email) do update set created_at=now(),expires_at=now()+interval '30 days'
 where teacher_email_preapprovals.expires_at<=now();
 get diagnostics added = row_count;
 return added;
end;
$$;
revoke all on function public.preapprove_teacher_emails(text[]) from public,anon,authenticated;
grant execute on function public.preapprove_teacher_emails(text[]) to authenticated;

create function public.claim_teacher_preapproval()
returns boolean language plpgsql security definer set search_path='' as $$
declare claimant uuid := auth.uid(); verified_email text;
begin
 if claimant is null then return false; end if;
 -- Read the provider-managed live address, never caller-supplied data or a
 -- JWT email. The row lock serializes this claim with changes to the address.
 select lower(btrim(u.email)) into verified_email from auth.users u
 where u.id=claimant and u.email_confirmed_at is not null and u.email is not null
 and nullif(u.email_change,'') is null for share;
 if verified_email is null then return false; end if;

 -- Claim, consume, and approve within the same transaction. In particular,
 -- an already approved account must never retain a stale reusable grant.
 perform 1 from public.profiles p where p.user_id=claimant and p.role='member'
  and p.approved is false and lower(btrim(p.email))=verified_email for update;
 if not found then return false; end if;
 delete from public.teacher_email_preapprovals p
 where p.email=verified_email and p.expires_at>now();
 if not found then return false; end if;
 update public.profiles set approved=true where user_id=claimant and role='member';
 return true;
end;
$$;
revoke all on function public.claim_teacher_preapproval() from public,anon,authenticated;
grant execute on function public.claim_teacher_preapproval() to authenticated;
commit;
