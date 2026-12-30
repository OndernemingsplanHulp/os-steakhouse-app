import { cache } from "react";
import { navigatie } from "@/modules/handboek/service";

/** Navigatie van het leesscherm; layout en pagina delen één opvraging per verzoek. */
export const haalNavigatie = cache(navigatie);
