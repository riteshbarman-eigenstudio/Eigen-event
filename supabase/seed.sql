-- LOCAL DEVELOPMENT ONLY. Never load this into a hosted project: the password is public.
-- Two organisations, one user per role. Sign in as <role>@alpha.example or <role>@beta.example
-- with the password: local-password-123
do $$
declare
  org record;
  member_role public.org_role;
  org_id uuid;
  new_user_id uuid;
  user_email text;
begin
  for org in select * from (values ('Alpha Events', 'alpha'), ('Beta Collective', 'beta')) as o (name, domain) loop
    insert into public.organizations (name, contact_email) values (org.name, 'owner@' || org.domain || '.example')
    returning id into org_id;

    foreach member_role in array enum_range(null::public.org_role) loop
      new_user_id := gen_random_uuid();
      user_email := member_role || '@' || org.domain || '.example';

      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change, email_change_token_new
      ) values (
        '00000000-0000-0000-0000-000000000000', new_user_id, 'authenticated', 'authenticated', user_email,
        extensions.crypt('local-password-123', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('full_name', initcap(replace(member_role::text, '_', ' ')) || ' ' || initcap(org.domain)),
        now(), now(), '', '', '', ''
      );

      insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
      values (gen_random_uuid(), new_user_id, new_user_id::text, 'email',
        jsonb_build_object('sub', new_user_id::text, 'email', user_email, 'email_verified', true), now(), now(), now());

      insert into public.memberships (organization_id, user_id, role) values (org_id, new_user_id, member_role);
    end loop;
  end loop;
end $$;
