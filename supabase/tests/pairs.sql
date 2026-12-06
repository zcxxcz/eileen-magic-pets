-- Read-only fixtures and aggregate checks; no real progress is returned or changed.
with schema as (
 select split_part(pg_get_functiondef('public.valid_game_state(jsonb)'::regprocedure),'$schema$',2)::jsonb as j
), template as (
 select jsonb_set('{"version":1,"pets":[{"id":"pet-1","species":"cat","name":"test","points":0,"generation":1,"location":"home","food":0,"eggReady":false,"eggProgress":0,"outfit":{"hand":"wand"}}],"selected":"pet-1","stars":0,"tickets":0,"lessons":[],"owned":["wand"],"eggs":0,"hatched":1,"routes":{"out":[[10,72],[90,25]],"back":[[90,25],[10,72]]},"trip":null}'::jsonb,'{owned}',j#>'{properties,owned,items,enum}') as s,j from schema
), equipment as (
 select slot, jsonb_array_elements_text(rule->'enum') as id from schema cross join lateral jsonb_each(j#>'{properties,pets,items,properties,outfit,properties}') rules(slot,rule)
), fixtures as (
 select jsonb_set(jsonb_set(jsonb_set(s,'{pets,0,princessOutfit}','{}'::jsonb),array['pets','0','princessOutfit',slot],to_jsonb(id)),'{pets,0,species}',to_jsonb(species)) as s
 from template cross join equipment cross join lateral jsonb_array_elements_text(j#>'{properties,pets,items,properties,species,enum}') species
), hair as (
 select jsonb_set(jsonb_set(jsonb_set(jsonb_set(s,'{pets,0,princessHair}','{"style":"hair-buns","color":"hair-rose"}'::jsonb),'{pets,0,baseStyle}','3'::jsonb),'{pets,0,princessBaseStyle}','2'::jsonb),'{foodCredits}','1'::jsonb) as s from template
)
select
 (select count(*) from fixtures) as tested_princess_equipment,
 (select bool_and(public.valid_game_state(s)) from fixtures) as all_princess_outfits_valid,
 (select bool_and(public.valid_game_state(s)) from hair) as earned_hair_food_and_base_clothes_valid,
 (select bool_and(not public.valid_game_state(jsonb_set(s,'{pets,0,outfit,hairStyle}','"hair-buns"'::jsonb))) from hair) as animal_hair_rejected,
 (select bool_and(not public.valid_game_state(jsonb_set(s,'{owned}','["wand"]'::jsonb))) from hair) as unowned_hair_rejected,
 (select bool_and(not public.valid_game_state(jsonb_set(s,'{foodCredits}','-1'::jsonb))) from hair) as negative_food_rejected,
 (select bool_and(not public.valid_game_state(jsonb_set(s,'{pets,0,princessOutfit}','{"top":"mint-top","dress":"rose-dress"}'::jsonb))) from template) as conflicting_royal_clothes_rejected,
 (select coalesce(bool_and(public.valid_game_state(state)),true) from public.game_saves) as existing_saves_valid,
 (select coalesce(bool_and(public.valid_game_state(state)),true) from public.game_save_history) as existing_history_valid;
