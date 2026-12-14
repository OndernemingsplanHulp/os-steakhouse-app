-- Verwijderen en terugzetten van handboekpagina's: alleen de beheerder (BESLUITEN 2026-12-14).
-- Vangnet naast de controle in de code: een manager mag zijn eigen vestigingspagina's wel wijzigen
-- (RLS 0013), maar niet de kolom gearchiveerd.
CREATE OR REPLACE FUNCTION app.alleen_beheerder_archiveert() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.gearchiveerd IS DISTINCT FROM (CASE WHEN TG_OP = 'INSERT' THEN false ELSE OLD.gearchiveerd END)
     AND current_user = 'os_app' AND NOT app.is_beheerder() THEN
    RAISE EXCEPTION 'alleen een beheerder mag verwijderen of terugzetten' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER handboek_pagina_archiveren BEFORE INSERT OR UPDATE ON handboek_pagina
  FOR EACH ROW EXECUTE FUNCTION app.alleen_beheerder_archiveert();
