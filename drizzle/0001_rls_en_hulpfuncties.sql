-- RLS en SQL-hulpfuncties (SPEC §9.8, laag 2: smal vangnet).
-- RLS dwingt alleen af: (1) vestigingsafscherming, (2) schrijven alleen door beheerders
-- (proef = model voor het handboek). Alle overige rechten staan in de code.
-- Policies falen dicht: zonder app.gebruiker_id geven ze niets terug.
-- De auth-tabellen van Better Auth vallen bewust buiten RLS.

CREATE SCHEMA IF NOT EXISTS app;
--> statement-breakpoint
REVOKE ALL ON SCHEMA app FROM PUBLIC;
--> statement-breakpoint
GRANT USAGE ON SCHEMA app TO os_app;
--> statement-breakpoint

-- Huidige gebruiker uit de transactie-lokale instelling; NULL als die ontbreekt.
CREATE OR REPLACE FUNCTION app.huidige_gebruiker() RETURNS text
LANGUAGE sql STABLE
SET search_path = pg_catalog
AS $$ SELECT nullif(current_setting('app.gebruiker_id', true), '') $$;
--> statement-breakpoint

-- SECURITY DEFINER: leest gebruiker_rol als eigenaar (os_beheer), zodat policies op
-- gebruiker_rol zelf niet recursief worden. Vaste search_path tegen kaping.
CREATE OR REPLACE FUNCTION app.is_beheerder() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT coalesce(
    EXISTS (
      SELECT 1 FROM public.gebruiker_rol
      WHERE gebruiker_id = app.huidige_gebruiker() AND rol = 'org_beheerder'
    ),
    false
  )
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.heeft_rol_op_vestiging(v uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT coalesce(
    app.is_beheerder() OR EXISTS (
      SELECT 1 FROM public.gebruiker_rol
      WHERE gebruiker_id = app.huidige_gebruiker() AND vestiging_id = v
    ),
    false
  )
$$;
--> statement-breakpoint

REVOKE ALL ON FUNCTION app.huidige_gebruiker() FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.is_beheerder() FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.heeft_rol_op_vestiging(uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app.huidige_gebruiker() TO os_app;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app.is_beheerder() TO os_app;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app.heeft_rol_op_vestiging(uuid) TO os_app;
--> statement-breakpoint

-- vestiging: zichtbaar met rol op die vestiging of als beheerder; schrijven alleen beheerder.
ALTER TABLE vestiging ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE vestiging FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY vestiging_lezen ON vestiging FOR SELECT TO os_app
  USING (app.heeft_rol_op_vestiging(id));
--> statement-breakpoint
CREATE POLICY vestiging_schrijven ON vestiging FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint

-- gebruiker_rol: ENABLE (geen FORCE): de SECURITY DEFINER-functies lezen deze tabel als
-- eigenaar. De app-rol is geen eigenaar en valt dus wél onder de policies.
ALTER TABLE gebruiker_rol ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY gebruiker_rol_lezen ON gebruiker_rol FOR SELECT TO os_app
  USING (gebruiker_id = app.huidige_gebruiker() OR app.is_beheerder()
         OR (vestiging_id IS NOT NULL AND app.heeft_rol_op_vestiging(vestiging_id)));
--> statement-breakpoint
CREATE POLICY gebruiker_rol_schrijven ON gebruiker_rol FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint

-- proef_item / proef_bijlage (tijdelijk, model voor handboek): lezen per vestiging,
-- schrijven alleen beheerder.
ALTER TABLE proef_item ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE proef_item FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY proef_item_lezen ON proef_item FOR SELECT TO os_app
  USING (app.heeft_rol_op_vestiging(vestiging_id));
--> statement-breakpoint
CREATE POLICY proef_item_schrijven ON proef_item FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint

ALTER TABLE proef_bijlage ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE proef_bijlage FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY proef_bijlage_lezen ON proef_bijlage FOR SELECT TO os_app
  USING (app.heeft_rol_op_vestiging(vestiging_id));
--> statement-breakpoint
CREATE POLICY proef_bijlage_schrijven ON proef_bijlage FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
