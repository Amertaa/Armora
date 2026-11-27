-- ARMORA catalog: three scents and the four product formats.
-- Prices (whole rupiah) and stock are starting values; admins edit them in /admin.
-- Re-running is safe: existing rows are left untouched.

insert into public.scents (id, number, name, character, sort_order)
values
  ('canopy', '01', 'CANOPY', 'Fresh / Green / Woody', 1),
  ('concrete', '02', 'CONCRETE', 'Ozonic / Citrus / Musk', 2),
  ('afterglow', '03', 'AFTERGLOW', 'Citrus / Amber / Soft Woody', 3)
on conflict (id) do nothing;

insert into public.products (
  slug, format, scent_id, name, description_id, description_en, price, stock, sort_order
)
values
  ('starter-kit-canopy', 'starter_kit', 'canopy', 'Starter Kit · CANOPY',
   'Fragrance 5 ml + case + keychain.', '5 ml fragrance + case + keychain.',
   189000, 40, 10),
  ('starter-kit-concrete', 'starter_kit', 'concrete', 'Starter Kit · CONCRETE',
   'Fragrance 5 ml + case + keychain.', '5 ml fragrance + case + keychain.',
   189000, 40, 11),
  ('starter-kit-afterglow', 'starter_kit', 'afterglow', 'Starter Kit · AFTERGLOW',
   'Fragrance 5 ml + case + keychain.', '5 ml fragrance + case + keychain.',
   189000, 40, 12),
  ('refill-canopy', 'refill', 'canopy', 'Refill 5 ml · CANOPY',
   'Botol fragrance 5 ml, untuk case yang sudah kamu punya.',
   'A 5 ml fragrance bottle for the case you already have.',
   79000, 60, 20),
  ('refill-concrete', 'refill', 'concrete', 'Refill 5 ml · CONCRETE',
   'Botol fragrance 5 ml, untuk case yang sudah kamu punya.',
   'A 5 ml fragrance bottle for the case you already have.',
   79000, 60, 21),
  ('refill-afterglow', 'refill', 'afterglow', 'Refill 5 ml · AFTERGLOW',
   'Botol fragrance 5 ml, untuk case yang sudah kamu punya.',
   'A 5 ml fragrance bottle for the case you already have.',
   79000, 60, 22),
  ('case-only', 'case_only', null, 'Case Only',
   'Case tambahan untuk warna dan suasana baru.',
   'An extra case for a new colour and a new mood.',
   99000, 30, 30),
  ('discovery-set', 'discovery_set', null, 'Discovery Set',
   'Tiga fragrance mini (CANOPY, CONCRETE, AFTERGLOW) untuk mulai bereksplorasi.',
   'Three fragrance minis (CANOPY, CONCRETE, AFTERGLOW) to begin your exploration.',
   129000, 25, 40)
on conflict (slug) do nothing;
