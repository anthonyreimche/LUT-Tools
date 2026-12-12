// LUT Tools in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel reads it through api.i18n, what it registers
// (the panel's title) Safelight translates under the same keys, and what the
// file readers and the library say about a file is made in English from
// src/messages.ts and matched back to its message where it is shown. Every
// locale file translates every key the extension shows; en.json holds only
// the English plural forms.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { writeCube } from "../src/cube";
import { ENCODINGS } from "../src/encoding";
import { EXPORT_FORMATS } from "../src/export-file";
import { activate, deactivate } from "../src/index";
import { createLibrary, type Library } from "../src/library";
import { cubeFrom } from "../src/lut";
import { MESSAGES, english, translateMessage, type Values } from "../src/messages";
import { LutPanel } from "../src/Panel";
import { NAME_KEY, idToUniform, qualified } from "../src/params";
import { inlinePreparer } from "../src/prepare";
import { initRuntime } from "../src/rt";
import { lookStage } from "../src/stage";
import { memoryStore } from "../src/store";
import { fakeApi, locale, type Message, type Rig } from "./support/fake-api";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const TRANSLATIONS = manifest.languages.available.filter((code) => code !== "en");

afterEach(cleanup);

const placeholders = (message: Message) => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((t) => t !== undefined);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

/** Every t("…") literal in the source, so a state no render below reaches is
 *  still checked. */
function sourceKeys(): string[] {
  const dir = join(ROOT, "src");
  return readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".d.ts"))
    .flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\bt\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string));
}

const cubeFile = (name: string, gain: number) =>
  new File([writeCube({ title: name, shaper: null, cube: cubeFrom(3, (r, g, b) => [r * gain, g, b]) })], `${name}.cube`);

async function panel(options: Parameters<typeof fakeApi>[1] = {}, bag: Record<string, unknown> = {}): Promise<{ rig: Rig; library: Library }> {
  const rig = fakeApi(bag, options);
  initRuntime(rig.api);
  rig.api.registerProcessingStage(lookStage());
  const library = createLibrary({ store: memoryStore(), setPage: () => {}, prepare: inlinePreparer(() => Promise.reject(new Error("no"))) });
  await library.reload();
  return { rig, library };
}

/** Picks `files` in the panel's Add files… input. */
function pick(container: HTMLElement, files: File[]): void {
  const input = container.querySelector('input[type="file"][multiple]') as HTMLInputElement;
  Object.defineProperty(input, "files", { value: files, configurable: true });
  fireEvent.change(input);
}

/** Every key LUT Tools shows: what it registers, what its panel asks for in
 *  the states it has, and every message a file or an export can be refused
 *  with. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const registered = fakeApi();
  activate(registered.api);
  for (const p of registered.panels) keys.add(p.title);
  deactivate();

  const empty = await panel();
  render(<LutPanel library={empty.library} />);
  for (const k of empty.rig.asked) keys.add(k);
  cleanup();

  const { rig, library } = await panel();
  const { container } = render(<LutPanel library={library} />);
  pick(container, [cubeFile("Warm", 1.1), new File(["LUT_3D_SIZE 2\n"], "Bad.cube")]);
  await waitFor(() => expect(rig.alerts).toHaveLength(1));
  fireEvent.contextMenu(screen.getByText("Warm").parentElement as HTMLElement);
  fireEvent.click(screen.getByText("Warm"));
  rig.confirm.answer = false;
  fireEvent.click(screen.getByLabelText("Remove Warm from the library"));
  await waitFor(() => expect(rig.confirm.asked).toHaveLength(1));
  for (const k of rig.asked) keys.add(k);
  cleanup();

  const missing = await panel({}, { [qualified("active")]: 1, [qualified("lut")]: idToUniform(777), [NAME_KEY]: "Kodak 2383" });
  render(<LutPanel library={missing.library} />);
  for (const k of missing.rig.asked) keys.add(k);
  cleanup();

  for (const k of sourceKeys()) keys.add(k);
  for (const m of MESSAGES) keys.add(m);
  for (const e of ENCODINGS) keys.add(e.label);
  for (const f of EXPORT_FORMATS) keys.add(f.label);
  return keys;
}

describe("LUT Tools in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    for (const code of TRANSLATIONS) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) {
      expect(typeof message, `en ${k} is a plural message`).toBe("object");
      expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
    }
  });

  it("matches every message it makes back to that message", () => {
    for (const message of MESSAGES) {
      const names = [...message.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      const values: Values = Object.fromEntries(names.map((name, i) => [name, name === "reason" ? "<reason>" : `<${name}${i}>`]));
      const asked: [string, Values | undefined][] = [];
      translateMessage(english(message, values), (key, v) => (asked.push([key, v]), key));
      expect(asked, message).toEqual([[message, names.length > 0 ? values : {}]]);
    }
  });

  it("leaves text that isn't one of its messages as it is", () => {
    const asked: string[] = [];
    expect(translateMessage("WebGL context lost", (k) => (asked.push(k), k))).toBe("WebGL context lost");
    expect(asked).toEqual([]);
  });

  it("draws the panel in the language in use", async () => {
    const fr = locale("fr");
    const { library } = await panel({ language: "fr", messages: fr });
    const { container } = render(<LutPanel library={library} />);
    expect(screen.getByText("Aucune LUT sur cette photo.")).toBeTruthy();
    expect(screen.getByText("La bibliothèque est vide.")).toBeTruthy();
    expect(screen.getByText("Ajouter des fichiers…").title).toBe(fr["Add .cube files or HaldCLUT images. Adding a missing LUT's file again brings it back."]);
    pick(container, [cubeFile("Warm", 1.1), cubeFile("Cool", 0.9)]);
    await waitFor(() => expect(screen.getByText("2 LUT, bibliothèque remplie à 1 %")).toBeTruthy());
    fireEvent.click(screen.getByText("Warm"));
    expect(screen.getByLabelText("Encodage d'entrée de la LUT")).toBeTruthy();
    expect([...screen.getByLabelText("Encodage d'entrée de la LUT").querySelectorAll("option")].map((o) => o.textContent)).toContain("Linéaire");
  });

  it("says why a file wasn't added in the language in use, and keeps Undo's step names in English", async () => {
    const de = locale("de");
    const { rig, library } = await panel({ language: "de", messages: de });
    const { container } = render(<LutPanel library={library} />);
    pick(container, [cubeFile("Warm", 1.1), new File(["LUT_3D_SIZE 1\n"], "Bad.cube")]);
    await waitFor(() => expect(rig.alerts).toHaveLength(1));
    expect(rig.alerts[0].title).toBe("LUTs hinzugefügt");
    expect(rig.alerts[0].message.split("\n")).toEqual([
      "1 LUT hinzugefügt.",
      "Eine Datei wurde nicht hinzugefügt:",
      "Bad.cube: LUT_3D_SIZE in Zeile 1 muss eine ganze Zahl von 2 bis 256 sein",
    ]);
    fireEvent.click(screen.getByText("Warm"));
    act(() => rig.sliders(container)[0].onCommit?.());
    expect(rig.commits).toEqual(["LUT", "LUT strength"]);
  });

  it("translates a reason inside a reason", () => {
    const zh = locale("zh-Hans");
    const rig = fakeApi({}, { language: "zh-Hans", messages: zh });
    const text = english("The image can't be read: {reason}", { reason: english("it isn't a PNG file") });
    expect(translateMessage(text, rig.api.i18n.t)).toBe("无法读取该图像：它不是 PNG 文件");
  });
});

