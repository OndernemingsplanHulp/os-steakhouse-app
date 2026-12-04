import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { handboekExtensies } from "@/modules/handboek/extensies";
import type { InhoudNode } from "@/modules/handboek/inhoud";

/**
 * Toont handboekinhoud server-side als React-elementen (geen ruwe HTML): alleen de bekende
 * extensies worden weergegeven en React escapet alle tekst.
 */
export function Inhoud({ inhoud }: { inhoud: InhoudNode }) {
  return (
    <div className="handboek-inhoud" data-testid="pagina-inhoud">
      {renderToReactElement({ content: inhoud, extensions: handboekExtensies })}
    </div>
  );
}
