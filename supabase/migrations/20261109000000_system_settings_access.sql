alter table public.system_settings enable row level security;

drop policy if exists "system_settings_read_authenticated" on public.system_settings;
create policy "system_settings_read_authenticated"
on public.system_settings
for select
to authenticated
using (true);

drop policy if exists "system_settings_write_admin" on public.system_settings;
create policy "system_settings_write_admin"
on public.system_settings
for all
to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN')
with check (public.get_user_role(auth.uid()) = 'ADMIN');

grant select on public.system_settings to authenticated;
grant update on public.system_settings to authenticated;

insert into public.system_settings (
  id,
  facility_name,
  address,
  phone,
  tax_code,
  enable_expiry_warning,
  auto_close_shift
)
values (
  1,
  'Bệnh viện Bạch Mai Cơ sở 2 (HNM)',
  '',
  '',
  '',
  true,
  false
)
on conflict (id) do nothing;
