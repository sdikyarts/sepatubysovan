-- Kids becomes a product category next to Men, Women and Unisex.
alter table products drop constraint if exists products_gender_check;
alter table products add constraint products_gender_check check (gender in ('Men', 'Women', 'Unisex', 'Kids'));
