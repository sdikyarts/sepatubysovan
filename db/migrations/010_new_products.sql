-- Three shoes from the shop's Instagram (posts of 25-26 December 2026): names, prices, old prices
-- and sizes as posted. Their photos are in /public/home, so deploy the site before applying this.
insert into products (id, brand, brand_slug, gender, name, image, images, price, old_price, sizes, details, position)
select v.id, v.brand, v.brand_slug, 'Unisex', v.name, '/home/' || v.id || '-1.webp',
       array(select '/home/' || v.id || '-' || n || '.webp' from generate_series(1, v.photos) as n),
       v.price, v.old_price, v.sizes, v.details, (select coalesce(max(position), 0) from products) + v.n
from (values
  (1, 'asics-gel-kayano-31', 'ASICS', 'asics', 'ASICS Gel-Kayano 31', 6, 1055000, 2599000, '{39}'::text[], '[["Warna", "Hijau Mint"], ["Kondisi", "Baru"]]'::jsonb),
  (2, 'ua-echo-x-mansory-teal', 'Under Armour', 'under-armour', 'UA Echo x Mansory Teal', 5, 1195000, 2999000, '{41}', '[["Warna", "Teal, Hitam"], ["Kondisi", "Baru"]]'),
  (3, 'ua-echo-x-mansory-orange', 'Under Armour', 'under-armour', 'UA Echo x Mansory Orange', 6, 1195000, 2999000, '{42.5,46}', '[["Warna", "Oranye, Hitam"], ["Kondisi", "Baru"]]')
) as v (n, id, brand, brand_slug, name, photos, price, old_price, sizes, details)
on conflict (id) do nothing;
