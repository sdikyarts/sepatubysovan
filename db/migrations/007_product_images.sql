-- Product photo gallery, in display order. images[1] is the main photo; the `image` column
-- mirrors it (kept so listings stay one column read). New photos live in the public
-- product-photos bucket; the seeded ones are the files already in /public/home.
alter table products add column if not exists images text[] not null default '{}';
update products set images = array[image] where cardinality(images) = 0;
