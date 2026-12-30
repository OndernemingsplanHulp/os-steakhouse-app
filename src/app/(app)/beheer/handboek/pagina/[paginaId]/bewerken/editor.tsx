"use client";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor as TiptapEditor,
} from "@tiptap/react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import {
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  LinkOff,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Save,
  Strikethrough,
  Table,
  Underline,
  Undo2,
} from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { cn } from "@/kern/ui/utils";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import { handboekExtensies } from "@/modules/handboek/extensies";
import type { InhoudNode } from "@/modules/handboek/inhoud";
import { Publiceerbalk } from "../../../../publiceerbalk";
import { slaPaginaOpActie } from "../../../acties";

type Props = { paginaId: string; titel: string; inhoud: InhoudNode; basisVersie: number };

export function Editor({ paginaId, titel: beginTitel, inhoud, basisVersie }: Props) {
  const router = useRouter();
  const [titel, setTitel] = useState(beginTitel);
  const [gewijzigd, setGewijzigd] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  const editor = useEditor({
    extensions: handboekExtensies,
    content: inhoud,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "handboek-inhoud rounded-b-xl border border-t-0 border-border bg-background p-4 sm:p-6",
        "aria-label": "Inhoud van de pagina",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: () => setGewijzigd(true),
  });

  useVerlaatWaarschuwing(gewijzigd);

  function opslaan() {
    if (!editor) return;
    start(async () => {
      setFout(null);
      const res = await slaPaginaOpActie(paginaId, {
        titel,
        inhoudJson: JSON.stringify(editor.getJSON()),
        basisVersie,
      });
      if (!res.ok) return setFout(res.fout);
      setGewijzigd(false);
      router.push(`/beheer/handboek/pagina/${paginaId}`);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="titel">Titel</Label>
        <Input
          id="titel"
          value={titel}
          maxLength={150}
          onChange={(e) => {
            setTitel(e.target.value);
            setGewijzigd(true);
          }}
          className="text-lg"
        />
      </div>
      <div>
        {editor && <Werkbalk editor={editor} paginaId={paginaId} onFout={setFout} />}
        <EditorContent editor={editor} />
      </div>
      <Publiceerbalk
        fout={fout ?? undefined}
        melding={null}
        gewijzigd={gewijzigd}
        uitleg={gewijzigd ? "Je wijzigingen zijn nog niet bewaard." : "Bewaren maakt een nieuwe versie; publiceren doe je daarna."}
      >
        <Button onClick={opslaan} bezig={bezig} disabled={!titel.trim()}>
          <Save aria-hidden />
          <span>
            Bewaren<span className="max-sm:hidden"> als concept</span>
          </span>
        </Button>
        {gewijzigd ? (
          <BevestigKnop
            variant="ghost"
            vraag="Wijzigingen weggooien?"
            bevestigLabel="Ja, weggooien"
            onBevestig={() => router.push(`/beheer/handboek/pagina/${paginaId}`)}
          >
            Annuleren
          </BevestigKnop>
        ) : (
          <Button variant="ghost" onClick={() => router.push(`/beheer/handboek/pagina/${paginaId}`)}>
            Annuleren
          </Button>
        )}
      </Publiceerbalk>
    </div>
  );
}

function Werkbalk({
  editor,
  paginaId,
  onFout,
}: {
  editor: TiptapEditor;
  paginaId: string;
  onFout: (f: string | null) => void;
}) {
  const bestandRef = useRef<HTMLInputElement>(null);
  /** Het veld voor het adres van een link staat open. */
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkFout, setLinkFout] = useState(false);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      tabel: e.isActive("table"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();

  async function uploadAfbeelding(bestand: File) {
    onFout(null);
    const fd = new FormData();
    fd.set("bestand", bestand);
    const res = await fetch(`/api/handboek/paginas/${paginaId}/afbeeldingen`, {
      method: "POST",
      body: fd,
    });
    const json = (await res.json().catch(() => ({}))) as { url?: string; fout?: string };
    if (!res.ok || !json.url) return onFout(json.fout ?? "Uploaden mislukt.");
    c()
      .setImage({ src: json.url, alt: bestand.name.replace(/\.[^.]+$/, "") })
      .run();
  }

  function sluitLink() {
    setLinkOpen(false);
    c().run();
  }

  function zetLink(href: string) {
    if (!/^(https?:\/\/|mailto:|\/(?!\/))/i.test(href)) return setLinkFout(true);
    c().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false);
  }

  return (
    <div
      role="toolbar"
      aria-label="Opmaak"
      className="sticky top-(--balk) z-10 flex flex-wrap gap-1 rounded-t-xl border border-border bg-card p-1"
    >
      <Knop label="Kop" actief={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}>
        <Heading2 />
      </Knop>
      <Knop label="Subkop" actief={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}>
        <Heading3 />
      </Knop>
      <Scheiding />
      <Knop label="Vet" actief={s.bold} onClick={() => c().toggleBold().run()}>
        <span className="text-base font-bold">B</span>
      </Knop>
      <Knop label="Cursief" actief={s.italic} onClick={() => c().toggleItalic().run()}>
        <Italic />
      </Knop>
      <Knop label="Onderstrepen" actief={s.underline} onClick={() => c().toggleUnderline().run()}>
        <Underline />
      </Knop>
      <Knop label="Doorhalen" actief={s.strike} onClick={() => c().toggleStrike().run()}>
        <Strikethrough />
      </Knop>
      <Scheiding />
      <Knop label="Opsomming" actief={s.bullet} onClick={() => c().toggleBulletList().run()}>
        <List />
      </Knop>
      <Knop
        label="Genummerde lijst"
        actief={s.ordered}
        onClick={() => c().toggleOrderedList().run()}
      >
        <ListOrdered />
      </Knop>
      <Knop label="Citaat of let op" actief={s.quote} onClick={() => c().toggleBlockquote().run()}>
        <Quote />
      </Knop>
      <Knop label="Scheidingslijn" onClick={() => c().setHorizontalRule().run()}>
        <Minus />
      </Knop>
      <Scheiding />
      <Knop label={s.link ? "Link verwijderen" : "Link"} actief={s.link || linkOpen} onClick={() => {
          if (s.link) return void c().unsetLink().run();
          setLinkFout(false);
          setLinkOpen(!linkOpen);
        }}
      >
        {s.link ? <LinkOff /> : <LinkIcon />}
      </Knop>
      <Knop
        label="Tabel invoegen"
        onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <Table />
      </Knop>
      <Knop label="Afbeelding" onClick={() => bestandRef.current?.click()}>
        <ImagePlus />
      </Knop>
      <input
        ref={bestandRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-label="Afbeelding kiezen"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void uploadAfbeelding(f);
        }}
      />
      <Scheiding />
      <Knop label="Ongedaan maken" disabled={!s.undo} onClick={() => c().undo().run()}>
        <Undo2 />
      </Knop>
      <Knop label="Opnieuw" disabled={!s.redo} onClick={() => c().redo().run()}>
        <Redo2 />
      </Knop>
      {linkOpen && (
        <form
          aria-label="Link toevoegen"
          className="flex w-full flex-wrap items-center gap-2 border-t border-border p-2"
          onSubmit={(e) => {
            e.preventDefault();
            zetLink(String(new FormData(e.currentTarget).get("href")).trim());
          }}
        >
          <Input
            name="href"
            aria-label="Adres van de link"
            placeholder="https://…"
            inputMode="url"
            autoComplete="off"
            autoFocus
            aria-invalid={linkFout}
            aria-describedby={linkFout ? "link-fout" : undefined}
            onKeyDown={(e) => e.key === "Escape" && sluitLink()}
            className="w-auto min-w-48 flex-1"
          />
          <Button type="submit">Link toevoegen</Button>
          <Button type="button" variant="ghost" onClick={sluitLink}>
            Annuleren
          </Button>
          {linkFout && (
            <p id="link-fout" role="alert" className="w-full text-sm text-destructive">
              Een link begint met https://, mailto: of /.
            </p>
          )}
        </form>
      )}
      {s.tabel && (
        <div className="flex w-full flex-wrap gap-1 border-t border-border pt-1">
          <TekstKnop onClick={() => c().addRowAfter().run()}>+ Rij</TekstKnop>
          <TekstKnop onClick={() => c().addColumnAfter().run()}>+ Kolom</TekstKnop>
          <TekstKnop onClick={() => c().deleteRow().run()}>− Rij</TekstKnop>
          <TekstKnop onClick={() => c().deleteColumn().run()}>− Kolom</TekstKnop>
          <TekstKnop onClick={() => c().deleteTable().run()}>Tabel verwijderen</TekstKnop>
        </div>
      )}
    </div>
  );
}

function Knop({
  label,
  actief,
  disabled,
  onClick,
  children,
}: {
  label: string;
  actief?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={actief}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-12 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-40 [&_svg]:size-5",
        actief && "bg-muted text-messing",
      )}
    >
      {children}
    </button>
  );
}

function TekstKnop({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="inline-flex h-12 items-center rounded-lg px-3 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      {children}
    </button>
  );
}

function Scheiding() {
  return <span aria-hidden className="mx-1 my-2 w-px bg-border" />;
}
