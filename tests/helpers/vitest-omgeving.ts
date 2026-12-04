/** Per testbestand: testdatabase gebruiken, nooit de ontwikkeldatabase. */
import { laadEnv } from "../../scripts/env";

laadEnv();
const appUrl = process.env.DATABASE_URL_TEST_APP;
if (!appUrl) throw new Error("DATABASE_URL_TEST_APP ontbreekt (draai pnpm db:init).");
process.env.DATABASE_URL_APP = appUrl;
process.env.DATABASE_URL_BEHEER = process.env.DATABASE_URL_TEST_BEHEER;
