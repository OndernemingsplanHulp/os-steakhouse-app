-- Bijlagen volgen de leesrechten van hun pagina (subquery valt onder RLS van handboek_pagina).
ALTER TABLE handboek_bijlage ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_bijlage FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_bijlage_lezen ON handboek_bijlage FOR SELECT TO os_app
  USING (EXISTS (SELECT 1 FROM handboek_pagina p WHERE p.id = handboek_bijlage.pagina_id));
--> statement-breakpoint
CREATE POLICY handboek_bijlage_schrijven ON handboek_bijlage FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
