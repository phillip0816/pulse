-- Development seed: 8 invented running groups (4 Madrid, 4 Mexico City),
-- each with weekly sessions for the next 4 weeks, so Discover is never empty.
-- Organizers are fake accounts with no password: nobody can log in as them.
-- Contact phones are left empty on purpose so no real number gets messaged.

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        confirmation_token, recovery_token, email_change_token_new, email_change,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       email, '', '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()
from (values
  ('a0000000-0000-0000-0000-000000000001', 'lucia.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000002', 'javier.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000003', 'carmen.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000004', 'andres.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000005', 'valeria.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000006', 'diego.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000007', 'ximena.seed@pulse.invalid'),
  ('a0000000-0000-0000-0000-000000000008', 'rodrigo.seed@pulse.invalid')
) as u(id, email)
on conflict (id) do nothing;

-- The signup trigger created empty profiles; fill them in.
update public.profiles p set name = v.name, city = v.city, pace_sec_km = v.pace
from (values
  ('a0000000-0000-0000-0000-000000000001'::uuid, 'Lucía Romero',   'madrid', 330),
  ('a0000000-0000-0000-0000-000000000002'::uuid, 'Javier Ortega',  'madrid', 300),
  ('a0000000-0000-0000-0000-000000000003'::uuid, 'Carmen Vidal',   'madrid', 390),
  ('a0000000-0000-0000-0000-000000000004'::uuid, 'Andrés Molina',  'madrid', 345),
  ('a0000000-0000-0000-0000-000000000005'::uuid, 'Valeria Núñez',  'cdmx',   360),
  ('a0000000-0000-0000-0000-000000000006'::uuid, 'Diego Fuentes',  'cdmx',   315),
  ('a0000000-0000-0000-0000-000000000007'::uuid, 'Ximena Robles',  'cdmx',   420),
  ('a0000000-0000-0000-0000-000000000008'::uuid, 'Rodrigo Salas',  'cdmx',   375)
) as v(id, name, city, pace)
where p.id = v.id;

insert into public.groups (id, name, activity, city, area, timezone, lat, lng, description,
                           admin_id, price_cents, currency, min_attended, fixed_info)
values
  ('b0000000-0000-0000-0000-000000000001', 'Retiro Amanecer', 'running', 'madrid', 'El Retiro',
   'Europe/Madrid', 40.4153, -3.6845,
   'Salimos con la primera luz. Vueltas al Retiro a ritmo de charla, café al terminar.',
   'a0000000-0000-0000-0000-000000000001', 0, 'EUR', 0,
   'Nos vemos en la Puerta de Alcalá, lado del parque. Si llueve, salimos igual.'),
  ('b0000000-0000-0000-0000-000000000002', 'Madrid Río Social Run', 'running', 'madrid', 'Madrid Río',
   'Europe/Madrid', 40.4021, -3.7193,
   'Grupo grande y abierto a la orilla del Manzanares. Dos ritmos: tranquilo y medio.',
   'a0000000-0000-0000-0000-000000000002', 0, 'EUR', 0,
   'Punto fijo: Puente de Toledo. Trae agua en verano.'),
  ('b0000000-0000-0000-0000-000000000003', 'Casa de Campo Trail', 'running', 'madrid', 'Casa de Campo',
   'Europe/Madrid', 40.4183, -3.7476,
   'Rutas de tierra con desnivel. Para gente con algo de base: pide 3 sesiones previas.',
   'a0000000-0000-0000-0000-000000000003', 500, 'EUR', 3,
   'Zapatilla de trail recomendada. Frontal en invierno.'),
  ('b0000000-0000-0000-0000-000000000004', 'Chamberí Night Run', 'running', 'madrid', 'Chamberí',
   'Europe/Madrid', 40.4344, -3.7038,
   'Después del trabajo, 7–8 km por Chamberí y el canal. Ritmo medio.',
   'a0000000-0000-0000-0000-000000000004', 0, 'EUR', 0,
   'Salida desde la Plaza de Olavide. Ropa reflectante, por favor.'),
  ('b0000000-0000-0000-0000-000000000005', 'Reforma Runners', 'running', 'cdmx', 'Paseo de la Reforma',
   'America/Mexico_City', 19.4270, -99.1677,
   'Corremos Reforma los domingos con el paseo ciclista. Todos los niveles.',
   'a0000000-0000-0000-0000-000000000005', 0, 'MXN', 0,
   'Nos juntamos en el Ángel de la Independencia, lado sur.'),
  ('b0000000-0000-0000-0000-000000000006', 'Chapultepec 10K Club', 'running', 'cdmx', 'Bosque de Chapultepec',
   'America/Mexico_City', 19.4204, -99.1819,
   'Entrenamos para 10K. Series los martes, fondo los sábados.',
   'a0000000-0000-0000-0000-000000000006', 5000, 'MXN', 0,
   'Punto: Monumento a los Niños Héroes. Cuota mensual, primera sesión gratis.'),
  ('b0000000-0000-0000-0000-000000000007', 'Coyoacán Slow Run', 'running', 'cdmx', 'Coyoacán',
   'America/Mexico_City', 19.3496, -99.1622,
   'Para empezar o volver a correr. Nadie se queda atrás, prometido.',
   'a0000000-0000-0000-0000-000000000007', 0, 'MXN', 0,
   'Salida desde los Viveros de Coyoacán, entrada de Av. Universidad.'),
  ('b0000000-0000-0000-0000-000000000008', 'Ajusco Trail Crew', 'running', 'cdmx', 'Ajusco',
   'America/Mexico_City', 19.2135, -99.2584,
   'Trail en altura. Vamos en coches compartidos. Pide 5 sesiones previas.',
   'a0000000-0000-0000-0000-000000000008', 15000, 'MXN', 5,
   'El precio incluye transporte desde Perisur. Lleva capa de lluvia.')
on conflict (id) do nothing;

-- Weekly sessions for the next 4 weeks. Each group: weekday (1 = Monday), local time.
insert into public.sessions (group_id, starts_at, meeting_point, distance_km, pace_sec_km,
                             capacity, what_to_bring, price_cents)
select g.id,
       ((date_trunc('week', now() at time zone g.timezone)::date + (t.dow - 1) + w * 7) + t.local_time)
         at time zone g.timezone,
       t.meeting_point, t.distance_km, t.pace, t.capacity, t.bring, g.price_cents
from public.groups g
join (values
  ('b0000000-0000-0000-0000-000000000001'::uuid, 2, time '07:00', 'Puerta de Alcalá',      6.0, 360, 30,   'Agua'),
  ('b0000000-0000-0000-0000-000000000001'::uuid, 6, time '08:30', 'Puerta de Alcalá',      8.0, 345, 30,   'Agua'),
  ('b0000000-0000-0000-0000-000000000002'::uuid, 4, time '19:30', 'Puente de Toledo',      7.0, 330, null, 'Agua y gorra'),
  ('b0000000-0000-0000-0000-000000000003'::uuid, 7, time '09:00', 'Lago de Casa de Campo', 14.0, 390, 15, 'Trail, agua, gel'),
  ('b0000000-0000-0000-0000-000000000004'::uuid, 3, time '20:00', 'Plaza de Olavide',      7.5, 315, 25,   'Ropa reflectante'),
  ('b0000000-0000-0000-0000-000000000005'::uuid, 7, time '07:30', 'Ángel de la Independencia', 10.0, 360, null, 'Agua'),
  ('b0000000-0000-0000-0000-000000000006'::uuid, 2, time '06:30', 'Niños Héroes',          8.0, 300, 20,   'Agua'),
  ('b0000000-0000-0000-0000-000000000006'::uuid, 6, time '07:00', 'Niños Héroes',          12.0, 330, 20,  'Agua y gel'),
  ('b0000000-0000-0000-0000-000000000007'::uuid, 5, time '07:00', 'Viveros de Coyoacán',   5.0, 450, 25,   'Ganas'),
  ('b0000000-0000-0000-0000-000000000008'::uuid, 7, time '06:00', 'Perisur, estacionamiento', 16.0, 420, 12, 'Capa, agua, comida')
) as t(group_id, dow, local_time, meeting_point, distance_km, pace, capacity, bring)
  on t.group_id = g.id
cross join generate_series(0, 4) as w
where ((date_trunc('week', now() at time zone g.timezone)::date + (t.dow - 1) + w * 7) + t.local_time)
        at time zone g.timezone > now()
  and ((date_trunc('week', now() at time zone g.timezone)::date + (t.dow - 1) + w * 7) + t.local_time)
        at time zone g.timezone < now() + interval '29 days';
