import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { handboekExtensies } from "@/modules/handboek/extensies";
import type { InhoudNode } from "@/modules/handboek/inhoud";
import { koppelVerwijzingen, type Verwijzing } from "./verwijzingen";

/**
 * Toont handboekinhoud server-side als React-elementen (geen ruwe HTML): alleen de bekende
 * extensies worden weergegeven en React escapet alle tekst. Zonder `verwijzingen`: de tekst zoals opgeslagen.
 */
export function Inhoud({ inhoud, verwijzingen, toonOnbekend }: { inhoud: InhoudNode; verwijzingen?: readonly Verwijzing[]; toonOnbekend?: boolean }) {
  return (
    <div className="handboek-inhoud" data-testid="pagina-inhoud">
      {renderToReactElement({ content: verwijzingen ? koppelVerwijzingen(inhoud, verwijzingen, toonOnbekend) : inhoud, extensions: handboekExtensies })}
    </div>
  );
}
