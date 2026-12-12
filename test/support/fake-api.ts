// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is a param bag in a zustand store, so a panel re-renders
// when it changes. Reads fall back to the defaults of the registered stages'
// uniforms, as Safelight's do. Core's Slider and the UI kit are plain
// elements that keep their props, so a test can drive them. api.i18n speaks
// the language it is given from that locale file's messages, English by
// default (with en.json's plural forms), and records every key it is asked for.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { create } from "zustand";
import type {
  CatalogPhoto,
  ContextMenuProps,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  SafelightAPI,
  SliderProps,
  StageTextureData,
  StylesheetContribution,
} from "../../src/safelight";
import { EXT_ID } from "../../src/params";

type Props = Record<string, unknown> & { children?: React.ReactNode };

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  unregistered: string[];
  stylesheets: StylesheetContribution[];
  /** The last texture each stage texture key was given, a variant's under
   *  "{stageId}.{key}#{variant}". */
  textures: Map<string, StageTextureData>;
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  /** The detail each undo step was committed with, in step order. */
  details: (string | undefined)[];
  /** Each setViewValues call, in order. */
  viewValues: (Record<string, unknown> | null)[];
  alerts: { title: string; message: string }[];
  /** What confirmDialog answers, and the titles it was asked with. */
  confirm: { answer: boolean; asked: string[] };
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The open context menu's props, if any. */
  menu(): ContextMenuProps | null;
  /** The catalogue's active photo. Develop opens its edit in a later update:
   *  see `loadEdit`. */
  setPhoto(photo: CatalogPhoto | undefined): void;
  /** Opens `photoId`'s edit in Develop, its id and param bag in one update, as
   *  core's develop store does. */
  loadEdit(photoId: string, params: Record<string, unknown>): void;
  /** Every key the extension asked api.i18n for. */
  asked: Set<string>;
}

/** A locale file's message: text, or one text per plural category. */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

type Values = Readonly<Record<string, string | number>>;

/** Picks the plural form by `count` and fills `{name}` placeholders, the way core does. */
function format(message: Message, values: Values | undefined, language: string): string {
  const count = values?.count;
  const text = typeof message === "string" ? message : typeof count === "number" ? (message[new Intl.PluralRules(language).select(count)] ?? message.other) : message.other;
  return text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));
}

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "locales");

/** A locale file of the extension's, by its language code. */
export const locale = (code: string): Record<string, Message> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));

export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = language === "en" ? locale("en") : {} }: { language?: string; messages?: Record<string, Message> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Values): string => {
    asked.add(key);
    return format(messages[key] ?? key, values, language);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const unregistered: string[] = [];
  const stylesheets: StylesheetContribution[] = [];
  const textures = new Map<string, StageTextureData>();
  const commits: string[] = [];
  const details: (string | undefined)[] = [];
  const viewValues: (Record<string, unknown> | null)[] = [];
  const alerts: { title: string; message: string }[] = [];
  const confirm = { answer: true, asked: [] as string[] };
  const defaults = new Map<string, unknown>();
  const photo = create<{ params: Record<string, unknown>; active: CatalogPhoto | undefined; developId: string | null }>()(() => ({
    params: { ...initial },
    active: undefined,
    developId: null,
  }));
  const developState = () => ({
    photoId: photo.getState().developId,
    setDynParams: (patch: Record<string, unknown>) => photo.setState((s) => ({ params: { ...s.params, ...patch } })),
    commitEdit: async (label: string, options?: { detail?: string }) => void (commits.push(label), details.push(options?.detail)),
  });
  const useDevelopStore = Object.assign(
    <T,>(select: (s: { photoId: string | null }) => T): T => photo((s) => select({ photoId: s.developId })),
    { getState: developState },
  );
  const sliderProps = new Map<number, SliderProps>();
  let menuProps: ContextMenuProps | null = null;
  let nextSlider = 0;

  function useParamScope(): ParamScope {
    const params = photo((s) => s.params);
    return {
      maskId: null,
      getParam: (key) => (key in params ? params[key] : defaults.get(key)),
      getParams: () => params,
      setParams: (patch) =>
        photo.setState((s) => {
          const next = { ...s.params, ...patch };
          for (const [key, value] of Object.entries(patch)) if (value === undefined) delete next[key];
          return { params: next };
        }),
      commit: (label, options) => void (commits.push(label), details.push(options?.detail)),
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  function ContextMenu(props: ContextMenuProps) {
    menuProps = props;
    React.useEffect(
      () => () => {
        menuProps = null;
      },
      [],
    );
    return React.createElement("div", { "data-menu": true });
  }

  const plain =
    (tag: string) =>
    ({ children, title, label, hint }: Props) =>
      React.createElement(tag, null, title as React.ReactNode, label as React.ReactNode, children, hint as React.ReactNode);
  const Button = ({ children, onClick, disabled, title }: Props) =>
    React.createElement("button", { onClick: onClick as () => void, disabled: disabled as boolean, title: title as string | undefined }, children);
  const TextInput = ({ value, onChange, ...rest }: Props) =>
    React.createElement("input", {
      ...rest,
      value: value as string,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => (onChange as (v: string) => void)(e.target.value),
    });
  const Select = ({ value, onChange, options, ariaLabel, title }: Props) =>
    React.createElement(
      "select",
      {
        "aria-label": ariaLabel as string,
        title: title as string | undefined,
        value: value as string,
        onChange: (e: React.ChangeEvent<HTMLSelectElement>) => (onChange as (v: string) => void)(e.target.value),
      },
      (options as { value: string; label: string }[]).map((o) => React.createElement("option", { key: o.value, value: o.value }, o.label)),
    );
  const ProgressBar = ({ value }: Props) => React.createElement("progress", { value: value as number });
  const List = ({ children, ariaLabel }: Props) => React.createElement("ol", { "aria-label": ariaLabel as string | undefined }, children);
  const ListRow = ({ label, current, renaming, onRename, onRenamingChange, onRemove, removeLabel, ...rest }: Props) => {
    const done = (name: string | null) => {
      if (name !== null && name.trim() && name.trim() !== label) (onRename as (n: string) => void)(name.trim());
      (onRenamingChange as ((r: boolean) => void) | undefined)?.(false);
    };
    return React.createElement(
      "li",
      null,
      renaming
        ? React.createElement("input", {
            "aria-label": "Name",
            autoFocus: true,
            defaultValue: label as string,
            onBlur: (e: React.FocusEvent<HTMLInputElement>) => done(e.currentTarget.value),
            onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") done(e.currentTarget.value);
              if (e.key === "Escape") done(null);
            },
          })
        : React.createElement("button", { ...rest, "aria-current": current ? "true" : undefined }, React.createElement("span", null, label as React.ReactNode)),
      onRemove ? React.createElement("button", { "aria-label": removeLabel as string, title: removeLabel as string, onClick: onRemove as () => void }, "×") : null,
    );
  };
  const ListGroup = ({ title, count, open, onOpenChange, children }: Props) =>
    React.createElement(
      "li",
      null,
      React.createElement("button", { "aria-expanded": open as boolean, onClick: () => (onOpenChange as (o: boolean) => void)(!open) }, title as React.ReactNode, React.createElement("span", null, count as number)),
      open ? React.createElement("ol", null, children) : null,
    );

  const tokens = new Proxy({}, { get: (_t, key) => `var(--${String(key)})` });

  const members = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c: PanelContribution) => void panels.push(c),
    registerProcessingStage: (c: ProcessingStageContribution) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
    },
    unregisterProcessingStage: (id: string) => void unregistered.push(id),
    registerStylesheet: (c: StylesheetContribution) => void stylesheets.push(c),
    setStageTexture: (stageId: string, key: string, tex: StageTextureData | null, variant?: string) => {
      const filed = variant === undefined ? `${stageId}.${key}` : `${stageId}.${key}#${variant}`;
      if (tex) textures.set(filed, tex);
      else textures.delete(filed);
    },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider, ContextMenu },
    ui: {
      Button,
      TextInput,
      Select,
      ProgressBar,
      List,
      ListRow,
      ListGroup,
      Field: plain("div"),
      Section: plain("section"),
      Stack: plain("div"),
      Row: plain("div"),
      tokens,
      alertDialog: async (o: { title: string; message: string }) => void alerts.push(o),
      confirmDialog: async (o: { title: string }) => {
        confirm.asked.push(o.title);
        return confirm.answer;
      },
    },
    develop: {
      useParamScope,
      setViewValues: (v: Record<string, unknown> | null) => void viewValues.push(v),
    },
    catalog: { useActivePhoto: () => photo((s) => s.active) },
    stores: { useDevelopStore },
    registry: { use: <T,>(select: (s: { processingStages: Record<string, unknown> }) => T): T => select({ processingStages: {} }) },
  };

  return {
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    unregistered,
    stylesheets,
    textures,
    params: () => photo.getState().params,
    commits,
    details,
    viewValues,
    alerts,
    confirm,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
    menu: () => menuProps,
    setPhoto: (active) => photo.setState({ active }),
    loadEdit: (developId, params) => photo.setState({ developId, params: { ...params } }),
    asked,
  };
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" && key !== "tokens" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
