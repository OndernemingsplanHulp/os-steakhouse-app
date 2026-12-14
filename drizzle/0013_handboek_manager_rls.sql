-- Handboek: vestigingsmanager wijzigt vestigingspagina's van de eigen vestiging (SPEC §13.22,
-- besluit 2026-12-14). Hij ziet die pagina's ook als concept/archief, met alle versies en de
-- publicatielog, en mag versies, publicaties en afbeeldingen toevoegen. Algemene pagina's,
-- andere vestigingen en hoofdstukken blijven alleen voor beheerders. Bestaande beheerder-policies
-- blijven staan; onderstaande policies komen erbij (permissieve policies tellen op).

-- Versies, publicaties en bijlagen: via een subquery op handboek_pagina. Die valt zelf onder
-- RLS (als os_app), dus de manager "ziet" alleen pagina's waarop een policy hieronder hem toelaat.
-- (Geen SECURITY DEFINER-functie: handboek_pagina heeft FORCE RLS, ook voor de eigenaar.)

CREATE POLICY handboek_pagina_manager_lezen ON handboek_pagina FOR SELECT TO os_app
  USING (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id));
--> statement-breakpoint
CREATE POLICY handboek_pagina_manager_toevoegen ON handboek_pagina FOR INSERT TO os_app
  WITH CHECK (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id));
--> statement-breakpoint
CREATE POLICY handboek_pagina_manager_wijzigen ON handboek_pagina FOR UPDATE TO os_app
  USING (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id))
  WITH CHECK (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id));
--> statement-breakpoint

CREATE POLICY handboek_versie_manager_lezen ON handboek_versie FOR SELECT TO os_app
  USING (EXISTS (
    SELECT 1 FROM handboek_pagina p
    WHERE p.id = pagina_id AND p.vestiging_id IS NOT NULL AND app.is_manager_van(p.vestiging_id)
  ));
--> statement-breakpoint
CREATE POLICY handboek_versie_manager_toevoegen ON handboek_versie FOR INSERT TO os_app
  WITH CHECK (EXISTS (
    SELECT 1 FROM handboek_pagina p
    WHERE p.id = pagina_id AND p.vestiging_id IS NOT NULL AND app.is_manager_van(p.vestiging_id)
  ));
--> statement-breakpoint

CREATE POLICY handboek_publicatie_manager_lezen ON handboek_publicatie FOR SELECT TO os_app
  USING (EXISTS (
    SELECT 1 FROM handboek_pagina p
    WHERE p.id = pagina_id AND p.vestiging_id IS NOT NULL AND app.is_manager_van(p.vestiging_id)
  ));
--> statement-breakpoint
CREATE POLICY handboek_publicatie_manager_toevoegen ON handboek_publicatie FOR INSERT TO os_app
  WITH CHECK (EXISTS (
    SELECT 1 FROM handboek_pagina p
    WHERE p.id = pagina_id AND p.vestiging_id IS NOT NULL AND app.is_manager_van(p.vestiging_id)
  ));
--> statement-breakpoint

CREATE POLICY handboek_bijlage_manager_toevoegen ON handboek_bijlage FOR INSERT TO os_app
  WITH CHECK (EXISTS (
    SELECT 1 FROM handboek_pagina p
    WHERE p.id = pagina_id AND p.vestiging_id IS NOT NULL AND app.is_manager_van(p.vestiging_id)
  ));
