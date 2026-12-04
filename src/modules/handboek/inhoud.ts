/**
 * Validatie van handboekinhoud (Tiptap-JSON) vóór opslag. Alleen bekende blokken en opmaak;
 * links alleen naar http(s), mailto of binnen de app; afbeeldingen alleen uit onze eigen opslag.
 */
import { z } from "zod";

export const NODE_TYPES = [
  "doc",
  "paragraph",
  "text",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "hardBreak",
  "horizontalRule",
  "table",
  "tableRow",
  "tableHeader",
  "tableCell",
  "image",
] as const;
export const MARK_TYPES = ["bold", "italic", "underline", "strike", "link"] as const;

export const AFBEELDING_URL = /^\/api\/handboek\/bestanden\/[0-9a-f-]{36}$/;
const VEILIGE_LINK = /^(https?:\/\/|mailto:|\/(?!\/))/i;
const MAX_INHOUD = 1_000_000;

export type InhoudNode = {
  type: (typeof NODE_TYPES)[number];
  attrs?: Record<string, unknown>;
  content?: InhoudNode[];
  text?: string;
  marks?: { type: (typeof MARK_TYPES)[number]; attrs?: Record<string, unknown> }[];
};

const attrs = z.record(z.string(), z.unknown()).optional();

const mark = z
  .object({ type: z.enum(MARK_TYPES), attrs })
  .refine((m) => m.type !== "link" || VEILIGE_LINK.test(String(m.attrs?.href ?? "")), {
    message: "Link niet toegestaan (alleen https, mailto of binnen de app).",
  });

const node: z.ZodType<InhoudNode> = z.lazy(() =>
  z
    .object({
      type: z.enum(NODE_TYPES),
      attrs,
      content: z.array(node).optional(),
      text: z.string().optional(),
      marks: z.array(mark).optional(),
    })
    .refine((n) => n.type !== "image" || AFBEELDING_URL.test(String(n.attrs?.src ?? "")), {
      message: "Afbeelding moet in het handboek zijn geüpload.",
    })
    .refine((n) => n.type !== "heading" || [2, 3, 4].includes(Number(n.attrs?.level)), {
      message: "Ongeldig kopniveau.",
    }),
);

export const inhoudSchema = node
  .refine((n) => n.type === "doc", { message: "Ongeldige inhoud." })
  .refine((n) => JSON.stringify(n).length <= MAX_INHOUD, { message: "Pagina is te groot." });

export const LEGE_INHOUD: InhoudNode = { type: "doc", content: [{ type: "paragraph" }] };
