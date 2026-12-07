-- Handboekimport: alleen beheerders zien en maken imports; een import is daarna onveranderbaar.
REVOKE UPDATE, DELETE, TRUNCATE ON handboek_import FROM os_app;
--> statement-breakpoint
ALTER TABLE handboek_import ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_import FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_import_lezen ON handboek_import FOR SELECT TO os_app
  USING (app.is_beheerder());
--> statement-breakpoint
CREATE POLICY handboek_import_toevoegen ON handboek_import FOR INSERT TO os_app
  WITH CHECK (app.is_beheerder());
