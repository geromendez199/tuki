-- Categorías de productos (veterinarias y comercios con catálogo).
alter table public.menu_items add column if not exists categoria text;
alter table public.menu_items drop constraint if exists menu_items_categoria_check;
alter table public.menu_items add constraint menu_items_categoria_check check (categoria is null or categoria in ('Medicamentos','Antiparasitarios','Alimento','Higiene y cuidado','Accesorios y juguetes','Suplementos','Otros'));

-- Clasificación inicial de El Yagua por nombre. Lo que no se reconoce queda en 'Otros'.
update public.menu_items set categoria = case
  when nombre ilike any (array['%bravecto%','%fipro%','%frontline%','%seresto%','%ecthol%','%ectholaner%','%ecthonil%','%collar%','%meltra%','%pipeta%','%overdog%','%total full%','%pulgar%','%knockout%','Acá No%','Pets Protector%']) then 'Antiparasitarios'
  when nombre ilike any (array['%skincare%','%shampoo%','%dermosedan%','%osspret%','%crema 6a%','%deslanador%','%tritohexidin%','%bioclin%','%sacapelos%','%dentalife%','%odontobiotic%','Alta Gama%']) then 'Higiene y cuidado'
  when nombre ilike any (array['%pelota%','%mamadera%','%tidy cat%','%polar fantasia%','%pollar fantasia%','%tallle%','%rollito%']) then 'Accesorios y juguetes'
  when nombre ilike any (array['%pro plan%','%old prince%','%excellent%','%jaspe%','%dog chow%','%cat chow%','%medium%','%mini %','%maxi%','%kitten%','%feline%','%felix%','%fancy feast%','%hairball%','%renal%','%urinary%','%diabetic%','%hypoallergenic%','%gastrointestinal%','%hepatic%','%satiety%','%recovery lata%','%poodle%','%yorkshire%','%puppy%','%perrolac%','%hueso%','%adulto%','Ageing%','Rubicat%','Sensible Gato%']) then 'Alimento'
  when nombre ilike any (array['%apoquel%','%amoxicilina%','%apetil%','%bactroprofen%','%cardial%','%cardiac%','%ciprovet%','%clindamicin%','%contal%','%diurene%','%doxi%','%enrofloxacina%','%fenobarbital%','%furosemida%','%incurin%','%itraconazol%','%karsivan%','%meloxivet%','%moxidex%','%neumoflogin%','%nogastrol%','%nortcrem%','%nortox%','%ohm%','%pantovier%','%pimocard%','%pimoden%','%prednisol%','%pretal%','%previcox%','%pyo derm%','%sulfatrim%','%t4%','%tandon%','%tau %','%tobramax%','%toracard%','%tramadol%','%ursomarina%','%gatolac%','%tears%','%otovier%','%sucravet%','%laxavet%','%corulets%','%prednisolona%','Acedan%']) then 'Medicamentos'
  when nombre ilike any (array['%osteocart%','%artrin%','%aurix%','%basken%','%bonelo%','%calm %','%gabaday%','%geriox%','%enzim%','%episol%','%probi%','%proteliv%','%trihepat%','%kualcohepat%','%nutripet%','%poten pet%','%relay c%','%urovier%','Colotrin%']) then 'Suplementos'
  else 'Otros' end
where local_id = 'loc-el-yagua' and categoria is null;
