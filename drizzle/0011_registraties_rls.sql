-- Registraties: RLS (SPEC §9.8 laag 2) en append-only versies/registraties.
-- Formulieren lezen: iedereen met een rol binnen bereik (algemeen = elke rol). Formulieren wijzigen:
-- beheerder alles; vestigingsmanager alleen formulieren van de eigen vestiging (nooit algemene).
-- Registraties lezen: beheerder en manager van die vestiging. Invoeren: rol op die vestiging.
-- Correctie (nieuwe versie met vorige_id): alleen beheerder of manager van die vestiging.

CREATE OR REPLACE FUNCTION app.is_manager_van(v uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT coalesce(
    EXISTS (
      SELECT 1 FROM public.gebruiker_rol
      WHERE gebruiker_id = app.huidige_gebruiker() AND rol = 'vestigingsmanager' AND vestiging_id = v
    ),
    false
  )
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.is_manager_van(uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app.is_manager_van(uuid) TO os_app;
--> statement-breakpoint

-- Onveranderbaar voor de app-rol (ook als een policy zou ontbreken).
REVOKE UPDATE, DELETE, TRUNCATE ON registratie, registratie_formulier_versie FROM os_app;
--> statement-breakpoint
REVOKE DELETE, TRUNCATE ON registratie_formulier FROM os_app;
--> statement-breakpoint

ALTER TABLE registratie_formulier ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE registratie_formulier FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY registratie_formulier_lezen ON registratie_formulier FOR SELECT TO os_app
  USING (
    app.is_beheerder()
    OR CASE WHEN vestiging_id IS NULL THEN app.heeft_enige_rol()
            ELSE app.heeft_rol_op_vestiging(vestiging_id) END
  );
--> statement-breakpoint
CREATE POLICY registratie_formulier_toevoegen ON registratie_formulier FOR INSERT TO os_app
  WITH CHECK (app.is_beheerder() OR (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id)));
--> statement-breakpoint
CREATE POLICY registratie_formulier_wijzigen ON registratie_formulier FOR UPDATE TO os_app
  USING (app.is_beheerder() OR (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id)))
  WITH CHECK (app.is_beheerder() OR (vestiging_id IS NOT NULL AND app.is_manager_van(vestiging_id)));
--> statement-breakpoint

ALTER TABLE registratie_formulier_versie ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE registratie_formulier_versie FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
-- De subquery valt zelf onder de RLS van registratie_formulier.
CREATE POLICY registratie_formulier_versie_lezen ON registratie_formulier_versie FOR SELECT TO os_app
  USING (EXISTS (SELECT 1 FROM registratie_formulier f WHERE f.id = formulier_id));
--> statement-breakpoint
CREATE POLICY registratie_formulier_versie_toevoegen ON registratie_formulier_versie FOR INSERT TO os_app
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM registratie_formulier f
      WHERE f.id = formulier_id
        AND (app.is_beheerder() OR (f.vestiging_id IS NOT NULL AND app.is_manager_van(f.vestiging_id)))
    )
  );
--> statement-breakpoint

ALTER TABLE registratie_concept ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE registratie_concept FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY registratie_concept_alles ON registratie_concept FOR ALL TO os_app
  USING (app.heeft_rol_op_vestiging(vestiging_id))
  WITH CHECK (
    app.heeft_rol_op_vestiging(vestiging_id)
    AND EXISTS (
      SELECT 1 FROM registratie_formulier f
      WHERE f.id = formulier_id AND (f.vestiging_id IS NULL OR f.vestiging_id = registratie_concept.vestiging_id)
    )
  );
--> statement-breakpoint

ALTER TABLE registratie ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE registratie FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY registratie_lezen ON registratie FOR SELECT TO os_app
  USING (app.is_beheerder() OR app.is_manager_van(vestiging_id));
--> statement-breakpoint
CREATE POLICY registratie_toevoegen ON registratie FOR INSERT TO os_app
  WITH CHECK (
    app.heeft_rol_op_vestiging(vestiging_id)
    AND (vorige_id IS NULL OR app.is_beheerder() OR app.is_manager_van(vestiging_id))
    AND EXISTS (
      SELECT 1 FROM registratie_formulier f
      WHERE f.id = formulier_id AND (f.vestiging_id IS NULL OR f.vestiging_id = registratie.vestiging_id)
    )
  );
