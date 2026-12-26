-- T2.5 Sample menu for the trial: 4 categories, 16 invented items.
-- Not a migration. Run once, after all migrations. Cleared before launch (T5.6).
-- Prices are integer agorot (4500 = 45 shekels).

do $$
begin
  if exists (select 1 from public.categories) then
    raise exception 'categories is not empty: the sample menu seems to be loaded already';
  end if;
end;
$$;

insert into public.categories (name, sort_order) values
  ('مشاوي', 1),
  ('سندويشات', 2),
  ('مقبلات', 3),
  ('مشروبات', 4);

insert into public.menu_items (category_id, name, description, price_agorot)
select c.id, i.name, i.description, i.price_agorot
from (values
  ('مشاوي',    'شيش طاووق',          'قطع دجاج متبلة مع خبز وثوم',     4500),
  ('مشاوي',    'كباب',               'لحم مفروم مشوي على الفحم',        5000),
  ('مشاوي',    'مشاوي مشكلة',        'شيش طاووق وكباب ولحمة لشخصين',   9500),
  ('مشاوي',    'أجنحة دجاج مشوية',   null,                              3800),
  ('سندويشات', 'سندويش فلافل',       'مع طحينة وخضار',                  1200),
  ('سندويشات', 'سندويش شاورما دجاج', 'مع ثوم ومخلل',                    2500),
  ('سندويشات', 'سندويش كباب',        null,                              2800),
  ('سندويشات', 'سندويش حلومي',       'جبنة حلومي مشوية مع بندورة',      2200),
  ('مقبلات',   'حمص',                'بزيت الزيتون',                    1800),
  ('مقبلات',   'متبل',               null,                              1800),
  ('مقبلات',   'تبولة',              'بقدونس وبرغل وليمون',             2000),
  ('مقبلات',   'فتوش',               'خضار مع خبز محمص ودبس رمان',      2000),
  ('مشروبات',  'ليمون بالنعناع',     null,                              1200),
  ('مشروبات',  'عصير برتقال طبيعي',  'معصور عند الطلب',                 1500),
  ('مشروبات',  'شاي',                null,                               600),
  ('مشروبات',  'قهوة عربية',         'مع هيل',                           800)
) as i (category_name, name, description, price_agorot)
join public.categories as c on c.name = i.category_name;

-- Expect 4 and 16.
select
  (select count(*) from public.categories) as categories,
  (select count(*) from public.menu_items) as menu_items;
