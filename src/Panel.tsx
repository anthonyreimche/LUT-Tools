// The Develop panel: the open photo's LUT with its strength and encodings,
// the library to pick from (hovering a LUT previews it on the photo), and
// exporting the photo's look as a LUT.

import { ENCODINGS, isEncoding, type EncodingId } from "./encoding";
import { EXPORT_FORMATS, download, formatById, type ExportFormatId } from "./export-file";
import { exportLook } from "./exporter";
import type { Library } from "./library";
import { translateMessage } from "./messages";
import { NAME_KEY, applyPatch, readLook, removePatch, settingsPatch, type LookSettings, type PhotoLook } from "./params";
import { hasLutExtension } from "./read-file";
import { React, api } from "./rt";
import type { SafelightAPI } from "./safelight";
import type { StoredLut } from "./store";
import { cls } from "./styles";

export function useLibrary(library: Library): number {
  return React.useSyncExternalStore(library.subscribe, library.revision);
}

/** What the photo's LUT is: none, one in the library, or one that has left it. */
export type LookState = { kind: "none" } | { kind: "applied"; entry: StoredLut } | { kind: "missing"; name: string | null };

export function lookState(look: PhotoLook, library: Library): LookState {
  if (look.key === 0) return { kind: "none" };
  const entry = library.byKey(look.key);
  return entry && entry.sig === look.sig ? { kind: "applied", entry } : { kind: "missing", name: look.name };
}

/** The values that draw `entry` on the photo, for the hover preview: the
 *  stage's uniforms only. */
export function previewValues(entry: StoredLut, strength: number): Record<string, unknown> {
  const values = applyPatch(entry.key, entry.sig, entry.layout, entry.name, { strength, inEnc: entry.inEnc, outEnc: entry.outEnc });
  delete values[NAME_KEY];
  return values;
}

type Translate = ReturnType<SafelightAPI["i18n"]["useT"]>;

const encodingOptions = (t: Translate) => ENCODINGS.map((e) => ({ value: String(e.id), label: t(e.label) }));

function groupsOf(entries: readonly StoredLut[], query: string): { folder: string; items: StoredLut[] }[] {
  const q = query.trim().toLowerCase();
  const shown = q ? entries.filter((e) => e.name.toLowerCase().includes(q) || e.folder.toLowerCase().includes(q)) : entries;
  const groups = new Map<string, StoredLut[]>();
  for (const e of shown) {
    const list = groups.get(e.folder);
    if (list) list.push(e);
    else groups.set(e.folder, [e]);
  }
  return [...groups].map(([folder, items]) => ({ folder, items }));
}

async function reportAdded(report: Awaited<ReturnType<Library["add"]>>, t: Translate): Promise<void> {
  if (report.refused.length === 0 && report.notes.length === 0) return;
  const lines: string[] = [];
  if (report.added.length > 0) lines.push(t("Added {count} LUTs.", { count: report.added.length }));
  for (const n of report.notes) lines.push(t("{file}: {reason}", { file: n.name, reason: translateMessage(n.note, t) }));
  if (report.refused.length > 0) {
    lines.push(t("{count} files weren't added:", { count: report.refused.length }));
    for (const r of report.refused.slice(0, 12)) lines.push(t("{file}: {reason}", { file: r.name, reason: translateMessage(r.reason, t) }));
    if (report.refused.length > 12) lines.push(t("…and {count} more.", { count: report.refused.length - 12 }));
  }
  await api.ui.alertDialog({ title: report.added.length > 0 ? t("LUTs added") : t("No LUTs added"), message: lines.join("\n") });
}

/** Keeps the library's remembered encodings for the applied LUT in step with
 *  the photo while the same photo and LUT stay open, so undo and redo of an
 *  encoding change reach the library too. Opening another photo, or putting
 *  on another LUT, only reads its encodings. The photo is Develop's, not the
 *  catalogue's active one: Develop changes it in the same update as the edit,
 *  where the active photo changes a render before the edit opens. */
function useRememberedEncodings(library: Library, look: PhotoLook, state: LookState): void {
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const { inEnc, outEnc } = look.settings;
  const entryId = state.kind === "applied" ? state.entry.id : null;
  const seen = React.useRef<{ photoId: string | null; key: number; inEnc: EncodingId; outEnc: EncodingId } | null>(null);
  React.useEffect(() => {
    const before = seen.current;
    seen.current = { photoId, key: look.key, inEnc, outEnc };
    if (!before || entryId === null || before.photoId !== photoId || before.key !== look.key) return;
    if (before.inEnc === inEnc && before.outEnc === outEnc) return;
    void library.setEncodings(entryId, inEnc, outEnc);
  }, [library, photoId, look.key, inEnc, outEnc, entryId]);
}

function CurrentLook({ library, look, state }: { library: Library; look: PhotoLook; state: LookState }) {
  useRememberedEncodings(library, look, state);
  const { Select, Button, Field, Stack, Row } = api.ui;
  const { Slider } = api.components;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const set = (s: LookSettings, commit: { label: string; detail: string } | null) => {
    scope.setParams(settingsPatch(look.key, s));
    if (commit) scope.commit(commit.label, { detail: commit.detail });
  };
  const setEncoding = (which: "inEnc" | "outEnc", value: string) => {
    const id = Number(value);
    if (!isEncoding(id)) return;
    const side = which === "inEnc" ? "Input" : "Output";
    set({ ...look.settings, [which]: id as EncodingId }, { label: "LUT encoding", detail: `${side} ${ENCODINGS[id].label}` });
  };
  const remove = () => {
    scope.setParams(removePatch());
    scope.commit("Remove LUT", { detail: (state.kind === "applied" ? state.entry.name : state.kind === "missing" ? state.name : null) ?? undefined });
  };

  if (state.kind === "none") return <p className={cls.note}>{t("No LUT on this photo.")}</p>;
  return (
    <Stack gap={6}>
      {state.kind === "missing" ? (
        <div className={cls.warning} role="status">
          {state.name
            ? t("“{name}” isn't in the LUT library, so the photo is drawn without it.", { name: state.name })
            : t("This photo's LUT isn't in the LUT library, so the photo is drawn without it.")}
        </div>
      ) : null}
      <Row gap={6} justify="space-between">
        <span className={cls.name}>
          {state.kind === "applied" ? state.entry.name : (state.name ?? t("Missing LUT"))}
        </span>
        <Button size="sm" variant="ghost" onClick={remove}>
          {t("Remove")}
        </Button>
      </Row>
      <Slider
        label={t("Strength")}
        value={Math.round(look.settings.strength * 100)}
        min={0}
        max={100}
        step={1}
        defaultValue={100}
        onChange={(v) => set({ ...look.settings, strength: v / 100 }, null)}
        onCommit={() => scope.commit("LUT strength", { detail: `Strength ${Math.round(look.settings.strength * 100)}%` })}
      />
      <Field label={t("Input")}>
        <Select
          title={t("The encoding the LUT expects. Most looks and film simulations expect sRGB.")}
          ariaLabel={t("LUT input encoding")}
          value={String(look.settings.inEnc)}
          options={encodingOptions(t)}
          onChange={(v) => setEncoding("inEnc", v)}
        />
      </Field>
      <Field label={t("Output")}>
        <Select
          title={t("The encoding the LUT produces.")}
          ariaLabel={t("LUT output encoding")}
          value={String(look.settings.outEnc)}
          options={encodingOptions(t)}
          onChange={(v) => setEncoding("outEnc", v)}
        />
      </Field>
    </Stack>
  );
}

const FOLDER_ATTR = "data-lut-folder";

/** The folder whose group header `target` is in. ListGroup takes no context
 *  menu handler, so the header is found as the disclosure button holding the
 *  folder's title. */
function headerFolder(list: Element, target: EventTarget): string | null {
  if (!(target instanceof Element)) return null;
  const header = target.closest("[aria-expanded]");
  if (!header || !list.contains(header)) return null;
  return header.querySelector(`[${FOLDER_ATTR}]`)?.getAttribute(FOLDER_ATTR) ?? null;
}

// Even halves while both labels fit on one line; past that the toolbar wraps
// and each button takes a row, so a label never breaks.
export const ADD_BUTTON = { flex: "1 1 0%", minWidth: "max-content" } as const;
const ADD_TIP = "Add .cube files or HaldCLUT images. Adding a missing LUT's file again brings it back.";

function LibraryList({ library, look, current }: { library: Library; look: PhotoLook; current: StoredLut | null }) {
  useLibrary(library);
  const { Button, TextInput, List, ListRow, ListGroup } = api.ui;
  const { ContextMenu } = api.components;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const [query, setQuery] = React.useState("");
  const [collapsed, setCollapsed] = React.useState<ReadonlySet<string>>(new Set());
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [menu, setMenu] = React.useState<{ x: number; y: number; entry?: StoredLut; folder?: string } | null>(null);
  const [adding, setAdding] = React.useState<{ done: number; total: number } | null>(null);
  const filesRef = React.useRef<HTMLInputElement>(null);
  const folderRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    folderRef.current?.setAttribute("webkitdirectory", "");
    return () => api.develop.setViewValues(null);
  }, []);

  // A preview belongs to the photo it was hovered over: another one opening
  // with the pointer still on a LUT draws without it.
  const photoId = api.catalog.useActivePhoto()?.id;
  React.useEffect(() => () => api.develop.setViewValues(null), [photoId]);

  const strength = look.key !== 0 ? look.settings.strength : 1;
  const preview = (entry: StoredLut | null) => api.develop.setViewValues(entry ? previewValues(entry, strength) : null);

  const apply = (entry: StoredLut) => {
    preview(null);
    scope.setParams(applyPatch(entry.key, entry.sig, entry.layout, entry.name, { strength: look.key !== 0 ? look.settings.strength || 1 : 1, inEnc: entry.inEnc, outEnc: entry.outEnc }));
    scope.commit("LUT", { detail: entry.name });
  };

  const addFrom = async (input: HTMLInputElement | null) => {
    const files = [...(input?.files ?? [])].filter((f) => hasLutExtension(f.name));
    if (input) input.value = "";
    if (files.length === 0) return;
    try {
      const report = await library.add(
        files.map((f) => ({ path: f.webkitRelativePath || f.name, bytes: async () => new Uint8Array(await f.arrayBuffer()) })),
        (done, total) => setAdding(done < total ? { done: done + 1, total } : null),
      );
      await reportAdded(report, t);
    } finally {
      setAdding(null);
    }
  };

  const removeEntries = async (entries: readonly StoredLut[], title: string) => {
    const sure = await api.ui.confirmDialog({
      title,
      message: t("Photos that use it keep their settings but are drawn without it, and say so, until you add the file again."),
      confirmLabel: t("Remove"),
      variant: "danger",
    });
    if (sure) await library.remove(entries.map((e) => e.id));
  };

  const removeOne = (entry: StoredLut) => void removeEntries([entry], t("Remove “{name}” from the library?", { name: entry.name }));

  const groups = groupsOf(library.entries(), query);
  const renderEntry = (entry: StoredLut) => (
    <ListRow
      key={entry.id}
      label={entry.name}
      title={entry.folder ? `${entry.folder}/${entry.name}` : entry.name}
      current={current?.id === entry.id}
      onClick={() => apply(entry)}
      onMouseEnter={() => preview(entry)}
      onContextMenu={(e) => {
        e.preventDefault();
        preview(null);
        setMenu({ x: e.clientX, y: e.clientY, entry });
      }}
      onRename={(name) => void library.rename(entry.id, name)}
      renaming={renaming === entry.id}
      onRenamingChange={(on) => setRenaming(on ? entry.id : null)}
      onRemove={() => removeOne(entry)}
      removeLabel={t("Remove {name} from the library", { name: entry.name })}
    />
  );

  return (
    <div>
      <div className={cls.toolbar}>
        <Button variant="secondary" size="sm" style={ADD_BUTTON} title={t(ADD_TIP)} disabled={adding !== null} onClick={() => filesRef.current?.click()}>
          {t("Add files…")}
        </Button>
        <Button variant="secondary" size="sm" style={ADD_BUTTON} title={t(ADD_TIP)} disabled={adding !== null} onClick={() => folderRef.current?.click()}>
          {t("Add folder…")}
        </Button>
      </div>
      {adding ? (
        <p className={cls.note} role="status">
          {t("Adding {done} of {total}…", adding)}
        </p>
      ) : null}
      <input ref={filesRef} type="file" multiple accept=".cube,.png,.tif,.tiff,.jpg,.jpeg" style={{ display: "none" }} onChange={(e) => void addFrom(e.currentTarget)} />
      <input ref={folderRef} type="file" style={{ display: "none" }} onChange={(e) => void addFrom(e.currentTarget)} />
      {library.entries().length === 0 ? (
        <p className={cls.empty}>{t("The library is empty.")}</p>
      ) : (
        <>
          <TextInput className={cls.search} type="search" placeholder={t("Search LUTs")} aria-label={t("Search LUTs")} value={query} onChange={setQuery} />
          {groups.length === 0 ? <p className={cls.empty}>{t("No LUT matches.")}</p> : null}
          <div
            onMouseLeave={() => preview(null)}
            onContextMenu={(e) => {
              const folder = headerFolder(e.currentTarget, e.target);
              if (folder === null) return;
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, folder });
            }}
          >
            <List ariaLabel={t("LUT library")}>
              {groups.map(({ folder, items }) =>
                folder === "" ? (
                  items.map(renderEntry)
                ) : (
                  <ListGroup
                    key={folder}
                    title={<span data-lut-folder={folder}>{folder}</span>}
                    count={items.length}
                    open={!collapsed.has(folder) || query.trim() !== ""}
                    onOpenChange={(open) =>
                      setCollapsed((s) => {
                        const next = new Set(s);
                        if (open) next.delete(folder);
                        else next.add(folder);
                        return next;
                      })
                    }
                  >
                    {items.map(renderEntry)}
                  </ListGroup>
                ),
              )}
            </List>
          </div>
          <LibraryRoom count={library.entries().length} usage={library.usage()} />
        </>
      )}
      {menu ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={
            menu.entry
              ? [
                  { label: t("Rename…"), onClick: () => menu.entry && setRenaming(menu.entry.id) },
                  "separator",
                  { label: t("Remove from library"), danger: true, onClick: () => menu.entry && removeOne(menu.entry) },
                ]
              : [
                  {
                    label: t("Remove folder from library"),
                    danger: true,
                    onClick: () => {
                      const folder = menu.folder ?? "";
                      const items = library.entries().filter((e) => e.folder === folder);
                      void removeEntries(items, t("Remove {count} LUTs in “{folder}” from the library?", { count: items.length, folder }));
                    },
                  },
                ]
          }
        />
      ) : null}
    </div>
  );
}

/** From here the panel says the library is nearly full. */
export const NEARLY_FULL = 0.9;

function LibraryRoom({ count, usage }: { count: number; usage: number }) {
  const { ProgressBar, Stack } = api.ui;
  const t = api.i18n.useT();
  const percent = Math.min(100, Math.ceil(usage * 100));
  return (
    <Stack gap={4}>
      <p className={cls.note} style={{ marginTop: 6 }}>
        {t("{count} LUTs, library {percent}% full", { count, percent })}
      </p>
      <div title={t("Remove LUTs you no longer use to make room for more. A 33-point LUT takes about an eighth of the room of a 65-point one.")}>
        <ProgressBar value={Math.min(1, usage)} />
      </div>
      {usage >= NEARLY_FULL ? (
        <p className={cls.warning} role="status">
          {usage >= 1 ? t("The library is full.") : t("The library is nearly full.")}
        </p>
      ) : null}
    </Stack>
  );
}

function ExportLook() {
  const { Select, Button, Stack, ProgressBar } = api.ui;
  const photo = api.catalog.useActivePhoto();
  const stages = api.registry.use((s) => s.processingStages);
  const t = api.i18n.useT();
  const [format, setFormat] = React.useState<ExportFormatId>("cube-33");
  const [progress, setProgress] = React.useState<number | null>(null);
  const [result, setResult] = React.useState<{ photoId: string; text: string } | null>(null);
  const note = result && result.photoId === photo?.id ? result.text : null;

  const run = async () => {
    if (!photo) return;
    const say = (text: string) => setResult({ photoId: photo.id, text });
    setResult(null);
    setProgress(0);
    try {
      const out = await exportLook(api, photo, Object.values(stages), formatById(format), setProgress);
      download(out.blob, out.fileName);
      say(
        out.leftOut.length > 0
          ? t("Saved {file}. A LUT can only hold colour and tone, so it leaves out: {list}.", { file: out.fileName, list: out.leftOut.join(", ") })
          : t("Saved {file}.", { file: out.fileName }),
      );
    } catch (err) {
      say(t("The look couldn't be exported: {reason}.", { reason: translateMessage(err instanceof Error ? err.message : String(err), t) }));
    } finally {
      setProgress(null);
    }
  };

  return (
    <Stack gap={6}>
      <Select ariaLabel={t("LUT format")} value={format} options={EXPORT_FORMATS.map((f) => ({ value: f.id, label: t(f.label) }))} onChange={(v) => setFormat(formatById(v).id)} />
      <Button
        size="sm"
        variant="secondary"
        full
        title={t("Saves this photo's colour and tone as a LUT, sRGB in and out.")}
        disabled={!photo || progress !== null}
        onClick={() => void run()}
      >
        {t("Export look as LUT…")}
      </Button>
      {progress !== null ? <ProgressBar value={progress} /> : null}
      {note ? (
        <p className={cls.note} role="status">
          {note}
        </p>
      ) : null}
    </Stack>
  );
}

export function LutPanel({ library }: { library: Library }) {
  useLibrary(library);
  const { Section, Stack } = api.ui;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const look = readLook((k) => scope.getParam(k));
  const state = lookState(look, library);
  return (
    <div style={{ padding: 12 }}>
      <Stack gap={10}>
        <CurrentLook library={library} look={look} state={state} />
        <Section title={t("Library")}>
          <LibraryList library={library} look={look} current={state.kind === "applied" ? state.entry : null} />
        </Section>
        <Section title={t("Export")}>
          <ExportLook />
        </Section>
      </Stack>
    </div>
  );
}
