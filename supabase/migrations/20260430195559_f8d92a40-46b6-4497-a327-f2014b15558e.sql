UPDATE auth.users
SET email = 'ingrid.espitia@betek.la',
    raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('email', 'ingrid.espitia@betek.la')
WHERE email = 'catalina.escobar@betek.la';

UPDATE auth.identities
SET identity_data = COALESCE(identity_data, '{}'::jsonb) || jsonb_build_object('email', 'ingrid.espitia@betek.la')
WHERE provider = 'email'
  AND user_id = (SELECT id FROM auth.users WHERE email = 'ingrid.espitia@betek.la');