import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { handboekExtensies } from "@/modules/handboek/extensies";
import type { InhoudNode } from "@/modules/handboek/inhoud";
import { koppelVerwijzingen, type Verwijzing } from "./verwijzingen";

/**
 * Toont handboekinhoud server-side als React-elementen (geen ruwe HTML): alleen de bekende
 * extensies worden weergegeven en React escapet alle tekst.
 */
export function Inhoud({ inhoud, verwijzingen = [] }: { inhoud: InhoudNode; verwijzingen?: readonly Verwijzing[] }) {
  return (
    <div className="handboek-inhoud" data-testid="pagina-inhoud">
      {renderToReactElement({ content: koppelVerwijzingen(inhoud, verwijzingen), extensions: handboekExtensies })}
    </div>
  );
}
