-- Handboek: RLS (SPEC §9.8 laag 2) en append-only versies/publicaties.
-- Lezen: beheerder alles; anderen alleen gepubliceerde, niet-gearchiveerde pagina's binnen bereik
-- (algemeen = iedereen met een rol; vestiging = rol op die vestiging). Schrijven: alleen beheerder.

-- Gepubliceerde versie moet bij dezelfde pagina horen.
ALTER TABLE handboek_pagina ADD CONSTRAINT handboek_pagina_gepubliceerd_eigen_fk
  FOREIGN KEY (id, gepubliceerde_versie_id) REFERENCES handboek_versie (pagina_id, id);
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.heeft_enige_rol() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT coalesce(
    EXISTS (SELECT 1 FROM public.gebruiker_rol WHERE gebruiker_id = app.huidige_gebruiker()),
    false
  )
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.heeft_enige_rol() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app.heeft_enige_rol() TO os_app;
--> statement-breakpoint

-- Versies en publicaties zijn onveranderbaar voor de app-rol (ook als een policy zou ontbreken).
REVOKE UPDATE, DELETE, TRUNCATE ON handboek_versie, handboek_publicatie FROM os_app;
--> statement-breakpoint

ALTER TABLE handboek_hoofdstuk ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_hoofdstuk FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_hoofdstuk_lezen ON handboek_hoofdstuk FOR SELECT TO os_app
  USING (app.heeft_enige_rol());
--> statement-breakpoint
CREATE POLICY handboek_hoofdstuk_schrijven ON handboek_hoofdstuk FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint

ALTER TABLE handboek_pagina ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_pagina FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_pagina_lezen ON handboek_pagina FOR SELECT TO os_app
  USING (
    app.is_beheerder()
    OR (
      gepubliceerde_versie_id IS NOT NULL
      AND NOT gearchiveerd
      AND CASE WHEN vestiging_id IS NULL THEN app.heeft_enige_rol()
               ELSE app.heeft_rol_op_vestiging(vestiging_id) END
    )
  );
--> statement-breakpoint
CREATE POLICY handboek_pagina_schrijven ON handboek_pagina FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint

ALTER TABLE handboek_versie ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_versie FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Niet-beheerders lezen alleen de gepubliceerde versie van een pagina die ze mogen zien
-- (de subquery valt zelf onder de RLS van handboek_pagina).
CREATE POLICY handboek_versie_lezen ON handboek_versie FOR SELECT TO os_app
  USING (
    app.is_beheerder()
    OR EXISTS (
      SELECT 1 FROM handboek_pagina p
      WHERE p.id = handboek_versie.pagina_id AND p.gepubliceerde_versie_id = handboek_versie.id
    )
  );
--> statement-breakpoint
CREATE POLICY handboek_versie_toevoegen ON handboek_versie FOR INSERT TO os_app
  WITH CHECK (app.is_beheerder());
--> statement-breakpoint

ALTER TABLE handboek_publicatie ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_publicatie FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_publicatie_lezen ON handboek_publicatie FOR SELECT TO os_app
  USING (app.is_beheerder());
--> statement-breakpoint
CREATE POLICY handboek_publicatie_toevoegen ON handboek_publicatie FOR INSERT TO os_app
  WITH CHECK (app.is_beheerder());
