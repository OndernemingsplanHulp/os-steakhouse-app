/**
 * Tiptap-extensies van het handboek. Gedeeld door de editor (browser) en de weergave voor
 * lezers (server), zodat beide exact dezelfde opmaak kennen. Wat hier niet staat, kan niet in
 * een pagina terechtkomen (zie ook inhoud.ts).
 */
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";

export const handboekExtensies = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    code: false,
    codeBlock: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    },
  }),
  TableKit.configure({ table: { resizable: false } }),
  Image.configure({ inline: false }),
];
