//#region src/encoding.ts
var e = [
	{
		id: 0,
		label: "sRGB"
	},
	{
		id: 1,
		label: "Rec.709 (gamma 2.4)"
	},
	{
		id: 2,
		label: "Gamma 2.2"
	},
	{
		id: 3,
		label: "Linear"
	}
];
function t(t) {
	return e.some((e) => e.id === t);
}
//#endregion
//#region src/messages.ts
var n = [
	"The file can't be read.",
	"The file can't be read: {reason}",
	"It is already in the library as {name}.",
	"Its key matches {name}'s; this file can't be told apart from it.",
	"The LUT library is full. Remove LUTs you no longer use from the library, then add this file again.",
	"The file isn't text, so it can't be a .cube LUT",
	"The file isn't a .cube LUT or a PNG, TIFF or JPEG HaldCLUT",
	"The image can't be read: {reason}",
	"The table holds values that aren't numbers",
	"Its entries run blue fastest; read in that order.",
	"Level {level} is resampled to {size} nodes an axis.",
	"Its {nodes}-node table is resampled to {size} nodes an axis.",
	"no canvas to decode it on",
	"The table entry on line {line} needs three numbers",
	"The table entry on line {line} isn't three numbers",
	"{keyword} on line {line} needs three numbers",
	"{keyword} on line {line} isn't three numbers",
	"{keyword} on line {line} needs two numbers",
	"{keyword} on line {line} isn't two numbers",
	"{keyword} on line {line} must run from a lower to a higher value",
	"{keyword} on line {line} must be a whole number from 2 to {max}",
	"{keyword} on line {line} comes after the table data",
	"{keyword} is given twice (line {line})",
	"Table data starts on line {line} before LUT_1D_SIZE or LUT_3D_SIZE",
	"The table has more entries than its size calls for (line {line})",
	"Line {line} isn't a keyword or a table entry: \"{text}\"",
	"{keyword} (line {line}): video-range LUTs aren't supported",
	"The file names no LUT_1D_SIZE or LUT_3D_SIZE",
	"LUT_1D_INPUT_RANGE is given without a 1D table",
	"LUT_3D_INPUT_RANGE is given without a 3D table",
	"DOMAIN_MIN must be below DOMAIN_MAX in every channel",
	"The table has {count} entries where its size calls for {expected}",
	"The table has {count} entries where its sizes call for {expected}",
	"A {width} × {height} image isn't a HaldCLUT: it must be square, {min} to {max} pixels a side, a whole number cubed",
	"The image has pixels that aren't numbers",
	"The image is the size of a HaldCLUT, but its pixels don't follow a HaldCLUT's colour grid",
	"row {row} has an unknown filter ({filter})",
	"it isn't a PNG file",
	"the {chunk} chunk is cut short",
	"the {chunk} chunk is damaged (checksum)",
	"it uses an unknown compression or filter method",
	"interlaced PNGs aren't supported; save it without interlacing",
	"it has a chunk this reader doesn't know ({chunk})",
	"the file is cut short",
	"it has no image header",
	"it has an unknown colour type ({type})",
	"it is greyscale: a HaldCLUT needs colour",
	"{bits}-bit samples of this colour type aren't supported",
	"its palette is missing",
	"its image data is damaged",
	"its image data is cut short",
	"a pixel names a colour the palette doesn't have",
	"its LZW data is damaged",
	"it isn't a TIFF file",
	"it lacks a required field (tag {tag})",
	"tiled TIFFs aren't supported; save it in strips",
	"TIFFs with separate colour planes aren't supported",
	"it isn't an RGB image",
	"its channels have different bit depths",
	"{bits}-bit floating-point samples aren't supported",
	"{bits}-bit integer samples aren't supported",
	"its predictor isn't supported",
	"its strips are missing",
	"a strip runs past the end of the file",
	"its Deflate data is damaged",
	"its compression ({compression}) isn't supported",
	"a strip is cut short",
	"the photo isn't open in Develop",
	"the photo couldn't be rendered"
], r = "reason";
function i(e, t = {}) {
	return e.replace(/\{(\w+)\}/g, (e, n) => t[n] === void 0 ? e : String(t[n]));
}
var a = (e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), o = n.map((e) => {
	let t = [...e.matchAll(/\{(\w+)\}/g)].map((e) => e[1]), n = a(e).replace(/\\\{\w+\\\}/g, "([\\s\\S]*?)");
	return {
		message: e,
		names: t,
		pattern: RegExp(`^${n}$`)
	};
}).sort((e, t) => e.names.length - t.names.length);
function s(e, t) {
	for (let { message: n, names: i, pattern: a } of o) {
		let o = a.exec(e);
		if (!o) continue;
		let c = {};
		return i.forEach((e, n) => {
			let i = o[n + 1];
			c[e] = e === r ? s(i, t) : /^\d+$/.test(i) ? Number(i) : i;
		}), t(n, c);
	}
	return e;
}
//#endregion
//#region src/pack.ts
var c = 4096, l = c * 4096;
function u(e) {
	return parseInt(e.slice(0, 8), 16) & 2147483647 || 1;
}
var d = (e) => Math.floor(e / 2 ** 29) % 4, f = (e) => `p${e}`;
function p(e) {
	let t = new Uint8Array(new Float32Array(e).buffer), n = 2166136261;
	for (let e of t) n = Math.imul(n ^ e, 16777619);
	return n >>> 0;
}
function m(e) {
	return p([
		e.kind,
		e.n3,
		e.n1,
		...e.lo3,
		...e.hi3,
		...e.lo1,
		...e.hi1,
		...e.range3,
		...e.range1
	]) & 2147483647;
}
function h(e) {
	let t = Infinity, n = -Infinity;
	for (let r of e.data) r < t && (t = r), r > n && (n = r);
	return n - t > 1e-9 ? [t, n] : [t, t + 1];
}
var g = (e, t) => Math.min(65535, Math.max(0, Math.round((e - t[0]) / (t[1] - t[0]) * 65535))), _ = (e) => e.kind & 1 ? 3 * (e.n1 - 1) : 0, v = (e) => e.kind & 2 ? 2 * e.n3 ** 3 : 0;
function y(e, t) {
	let n = [0, 1], r = {
		kind: +!!e.shaper | (e.cube ? 2 : 0),
		n3: e.cube?.size ?? 2,
		n1: e.shaper?.size ?? 2,
		lo3: e.cube ? [...e.cube.lo] : [
			0,
			0,
			0
		],
		hi3: e.cube ? [...e.cube.hi] : [
			1,
			1,
			1
		],
		lo1: e.shaper ? [...e.shaper.lo] : [
			0,
			0,
			0
		],
		hi1: e.shaper ? [...e.shaper.hi] : [
			1,
			1,
			1
		],
		range3: e.cube ? h(e.cube) : n,
		range1: e.shaper ? h(e.shaper) : n
	}, i = new Uint8Array(4 * (_(r) + v(r))), a = 0;
	if (e.shaper) {
		let t = r.n1, n = e.shaper.data;
		for (let e = 0; e < 3; e++) for (let o = 0; o < t - 1; o++) {
			let t = g(n[3 * o + e], r.range1), s = g(n[3 * (o + 1) + e], r.range1);
			i[a] = t >> 8, i[a + 1] = t & 255, i[a + 2] = s >> 8, i[a + 3] = s & 255, a += 4;
		}
	}
	if (e.cube) {
		let t = e.cube.data;
		for (let e = 0; e < t.length; e += 3) {
			for (let n = 0; n < 3; n++) {
				let o = g(t[e + n], r.range3);
				i[a + n] = o >> 8, i[a + 4 + n] = o & 255;
			}
			a += 8;
		}
	}
	return {
		key: t,
		layout: r,
		sig: m(r),
		texels: i
	};
}
function b(e) {
	for (let t = Math.max(8, 2 ** Math.ceil(Math.log2(Math.max(1, 2 * e.length))));; t *= 2) {
		let n = new Uint8Array(t), r = !0;
		for (let i of [...e].sort((e, t) => e - t)) {
			let e = 0;
			for (; e < 4 && n[i + e & t - 1];) e++;
			if (e === 4) {
				r = !1;
				break;
			}
			n[i + e & t - 1] = 1;
		}
		if (r) return t;
	}
}
function x(e) {
	return 1 + 3 * b(e.map((e) => e.key)) + e.reduce((e, t) => e + t.texels.length / 4, 0);
}
function S(e) {
	let t = e.map((e) => e.key);
	if (new Set(t).size !== t.length) throw Error("two LUTs with one key");
	let n = b(t), r = x(e);
	if (r > 16777216) throw Error("the LUTs don't fit in one atlas");
	let i = Math.max(1, Math.ceil(r / c)), a = new Uint8Array(c * i * 4), o = new DataView(a.buffer), s = (e, t) => o.setUint32(4 * e, t >>> 0, !0);
	s(0, n);
	let l = /* @__PURE__ */ new Map(), u = 1 + 3 * n, d = [...e].sort((e, t) => e.key - t.key);
	for (let e of d) {
		let t = e.key & n - 1;
		for (; o.getUint32(4 * (1 + 3 * t), !0) !== 0;) t = t + 1 & n - 1;
		s(1 + 3 * t, e.key), s(2 + 3 * t, u), s(3 + 3 * t, e.sig), a.set(e.texels, 4 * u), l.set(e.key, u), u += e.texels.length / 4;
	}
	return {
		width: c,
		height: i,
		data: a,
		offsets: l,
		slots: n
	};
}
//#endregion
//#region src/library.ts
var C = new Intl.Collator(void 0, {
	numeric: !0,
	sensitivity: "base"
});
function w(e) {
	return [...e].sort((e, t) => C.compare(e.folder, t.folder) || C.compare(e.name, t.name));
}
function T(e) {
	return e.split(/[\\/]/).slice(0, -1).join("/");
}
var E = (e) => ({
	key: e.key,
	sig: e.sig,
	layout: e.layout,
	texels: e.texels
}), D = i("The LUT library is full. Remove LUTs you no longer use from the library, then add this file again."), O = class {
	keys = [];
	blockTexels = 0;
	take(e, t) {
		this.keys.push(e), this.blockTexels += t;
	}
	texelsWith(e, t = 0) {
		let n = e === void 0 ? this.keys : [...this.keys, e];
		return n.length === 0 ? 0 : 1 + 3 * b(n) + this.blockTexels + t;
	}
};
function k(e) {
	let t = Array.from({ length: 4 }, () => new O());
	for (let n of e) t[d(n.key)].take(n.key, n.texels.length / 4);
	return t;
}
function A(e) {
	let t = /* @__PURE__ */ new Map(), n = [], r = 0, a = 0, o = Array.from({ length: 4 }, () => ({
		ids: "",
		version: 0
	})), s = /* @__PURE__ */ new Set();
	function c() {
		r++;
		for (let e of s) e();
	}
	function u() {
		n = w(t.values());
		let r = Array.from({ length: 4 }, () => []);
		for (let e of n) r[d(e.key)].push(e);
		let i = k(n);
		a = Math.max(...i.map((e) => e.texelsWith() / l)), r.forEach((t, n) => {
			let r = t.map((e) => e.id).sort().join(","), i = o[n];
			if (r === i.ids) return;
			if (i.ids = r, t.length === 0) {
				e.setPage(n, null);
				return;
			}
			let a = S(t.map(E));
			e.setPage(n, {
				data: a.data,
				width: a.width,
				height: a.height,
				format: "rgba8",
				version: ++i.version
			});
		}), c();
	}
	async function f() {
		let n = await e.store.all();
		t = new Map(n.map((e) => [e.id, e])), u();
	}
	let p = e.channel?.listen(() => void f());
	function m() {
		u(), e.channel?.post();
	}
	return {
		entries: () => n,
		get: (e) => t.get(e),
		byKey: (e) => n.find((t) => t.key === e),
		async add(n, r) {
			let a = {
				added: [],
				refused: [],
				notes: []
			}, o = new Map([...t.values()].map((e) => [e.key, e])), s = k(t.values());
			for (let [c, l] of n.entries()) {
				r?.(c, n.length);
				let u = l.path.split(/[\\/]/).pop() ?? l.path, f;
				try {
					f = await l.bytes();
				} catch {
					a.refused.push({
						name: u,
						reason: i("The file can't be read.")
					});
					continue;
				}
				let p = await e.prepare(u, f);
				if (!p.ok) {
					a.refused.push({
						name: u,
						reason: p.error
					});
					continue;
				}
				let m = t.get(p.hash) ?? a.added.find((e) => e.id === p.hash);
				if (m) {
					a.refused.push({
						name: u,
						reason: i("It is already in the library as {name}.", { name: m.name })
					});
					continue;
				}
				let h = o.get(p.key);
				if (h) {
					a.refused.push({
						name: u,
						reason: i("Its key matches {name}'s; this file can't be told apart from it.", { name: h.name })
					});
					continue;
				}
				let g = s[d(p.key)];
				if (g.texelsWith(p.key, p.texels.length / 4) > 16777216) {
					a.refused.push({
						name: u,
						reason: D
					});
					continue;
				}
				let _ = {
					id: p.hash,
					key: p.key,
					sig: p.sig,
					name: p.title,
					folder: T(l.path),
					format: p.format,
					layout: p.layout,
					texels: p.texels,
					inEnc: 0,
					outEnc: 0,
					addedAt: Date.now()
				};
				await e.store.put(_), o.set(_.key, _), g.take(_.key, _.texels.length / 4), a.added.push(_);
				for (let e of p.notes) a.notes.push({
					name: u,
					note: e
				});
			}
			if (r?.(n.length, n.length), a.added.length > 0) {
				for (let e of a.added) t.set(e.id, e);
				m();
			}
			return a;
		},
		async rename(n, r) {
			let i = t.get(n), a = r.trim();
			if (!i || a === "" || a === i.name) return;
			let o = {
				...i,
				name: a
			};
			await e.store.put(o), t.set(n, o), m();
		},
		async remove(n) {
			let r = n.filter((e) => t.has(e));
			if (r.length !== 0) {
				for (let n of r) await e.store.delete(n), t.delete(n);
				m();
			}
		},
		async setEncodings(r, i, a) {
			let o = t.get(r);
			if (!o || o.inEnc === i && o.outEnc === a) return;
			let s = {
				...o,
				inEnc: i,
				outEnc: a
			};
			await e.store.put(s), t.set(r, s), n = w(t.values()), c(), e.channel?.post();
		},
		usage: () => a,
		revision: () => r,
		subscribe(e) {
			return s.add(e), () => void s.delete(e);
		},
		reload: f,
		dispose() {
			p?.(), s.clear();
		}
	};
}
function ee(e) {
	if (typeof BroadcastChannel > "u") return;
	let t = new BroadcastChannel(e);
	return {
		post: () => t.postMessage("changed"),
		listen(e) {
			let n = () => e();
			return t.addEventListener("message", n), () => {
				t.removeEventListener("message", n), t.close();
			};
		}
	};
}
//#endregion
//#region src/lut.ts
var te = 65536, ne = (e, t, n) => e < t ? t : e > n ? n : e;
function re(e) {
	let [t, n, r] = e;
	return t >= n ? n >= r ? [
		0,
		1,
		2
	] : t >= r ? [
		0,
		2,
		1
	] : [
		2,
		0,
		1
	] : r >= n ? [
		2,
		1,
		0
	] : r >= t ? [
		1,
		2,
		0
	] : [
		1,
		0,
		2
	];
}
function j(e, t, n, r = 1) {
	let i = t - 1, a = [
		0,
		0,
		0
	], o = [
		0,
		0,
		0
	], s = [
		0,
		0,
		0
	];
	for (let e = 0; e < 3; e++) {
		s[e] = ne(n[e], 0, 1);
		let r = s[e] * i;
		a[e] = Math.min(Math.floor(r), t - 2), o[e] = r - a[e];
	}
	let c = re(o), l = [
		a[0],
		a[1],
		a[2]
	], u = (e) => 3 * (e[0] + t * (e[1] + t * e[2])), d = u(l), f = [
		e[d],
		e[d + 1],
		e[d + 2]
	], p = Array(9).fill(0);
	for (let t of c) {
		l[t] += 1;
		let n = u(l);
		for (let r = 0; r < 3; r++) {
			let a = e[n + r] - e[d + r];
			f[r] += o[t] * a, p[3 * t + r] = a * i;
		}
		d = n;
	}
	for (let e = 0; e < 3; e++) {
		let t = n[e] - s[e];
		if (t !== 0) for (let n = 0; n < 3; n++) f[n] += p[3 * e + n] * t;
	}
	if (r !== 1) {
		for (let e = 0; e < 3; e++) f[e] /= r;
		for (let e = 0; e < 9; e++) p[e] /= r;
	}
	return {
		value: f,
		jac: p
	};
}
function ie(e, t) {
	let n = [
		0,
		0,
		0
	];
	for (let r = 0; r < 3; r++) n[r] = (t[r] - e.lo[r]) / (e.hi[r] - e.lo[r]);
	return j(e.data, e.size, n).value;
}
function ae(e, t, n = [
	0,
	0,
	0
], r = [
	1,
	1,
	1
]) {
	let i = new Float64Array(e * e * e * 3), a = (t, i) => n[t] + (r[t] - n[t]) * i / (e - 1), o = 0;
	for (let n = 0; n < e; n++) for (let r = 0; r < e; r++) for (let s = 0; s < e; s++) {
		let e = t(a(0, s), a(1, r), a(2, n));
		i[o++] = e[0], i[o++] = e[1], i[o++] = e[2];
	}
	return {
		size: e,
		lo: [...n],
		hi: [...r],
		data: i
	};
}
function oe(e, t) {
	return e.size === t ? e : ae(t, (t, n, r) => ie(e, [
		t,
		n,
		r
	]), e.lo, e.hi);
}
//#endregion
//#region src/cube.ts
var se = 256, M = (e) => ({
	ok: !1,
	error: e
});
function ce(e, t, n) {
	if (e.length !== 3) return n === null ? i("The table entry on line {line} needs three numbers", { line: t }) : i("{keyword} on line {line} needs three numbers", {
		keyword: n,
		line: t
	});
	let r = e.map(Number);
	return r.every(Number.isFinite) ? [
		r[0],
		r[1],
		r[2]
	] : n === null ? i("The table entry on line {line} isn't three numbers", { line: t }) : i("{keyword} on line {line} isn't three numbers", {
		keyword: n,
		line: t
	});
}
function le(e, t, n) {
	if (e.length !== 2) return i("{keyword} on line {line} needs two numbers", {
		keyword: n,
		line: t
	});
	let r = e.map(Number);
	return r.every(Number.isFinite) ? r[0] < r[1] ? [r[0], r[1]] : i("{keyword} on line {line} must run from a lower to a higher value", {
		keyword: n,
		line: t
	}) : i("{keyword} on line {line} isn't two numbers", {
		keyword: n,
		line: t
	});
}
function ue(e, t, n, r) {
	let a = e.length === 1 ? Number(e[0]) : NaN;
	return !Number.isInteger(a) || a < 2 || a > r ? i("{keyword} on line {line} must be a whole number from 2 to {max}", {
		keyword: n,
		line: t,
		max: r
	}) : a;
}
function N(e, t) {
	let n = e.length, r = 0, i = 0;
	for (let a = 0; a < n; a++) r += e[a], i += t[a];
	r /= n, i /= n;
	let a = 0, o = 0, s = 0;
	for (let c = 0; c < n; c++) {
		let n = e[c] - r, l = t[c] - i;
		a += n * l, o += n * n, s += l * l;
	}
	return o > 0 && s > 0 ? a / Math.sqrt(o * s) : 0;
}
function de(e, t) {
	if (t < 3) return !1;
	let n = t * t * t, r = new Float64Array(n), i = new Float64Array(n), a = new Float64Array(n), o = new Float64Array(n);
	for (let s = 0; s < n; s++) r[s] = s % t, i[s] = Math.floor(s / (t * t)), a[s] = e[3 * s], o[s] = e[3 * s + 2];
	let s = N(a, r) + N(o, i);
	return N(a, i) + N(o, r) > s + .5;
}
function fe(e, t) {
	let n = new Float64Array(e.length);
	for (let r = 0; r < t; r++) for (let i = 0; i < t; i++) for (let a = 0; a < t; a++) {
		let o = 3 * (r + t * (i + t * a)), s = 3 * (a + t * (i + t * r));
		n[s] = e[o], n[s + 1] = e[o + 1], n[s + 2] = e[o + 2];
	}
	return n;
}
function pe(e, t) {
	let n = null, r = null, a = null, o = null, s = null, c = null, l = null, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Float64Array(), f = 0, p = !1, m = e.replace(/^﻿/, "").split(/\r\n|\r|\n/);
	for (let e = 0; e < m.length; e++) {
		let t = e + 1, h = m[e].trim();
		if (h.startsWith("TITLE")) {
			if (p) return M(i("{keyword} on line {line} comes after the table data", {
				keyword: "TITLE",
				line: t
			}));
			if (u.has("TITLE")) return M(i("{keyword} is given twice (line {line})", {
				keyword: "TITLE",
				line: t
			}));
			u.add("TITLE");
			let e = h.slice(5).trim(), r = /^"([^"]*)"/.exec(e);
			n = (r ? r[1] : e.split("#")[0]).trim();
			continue;
		}
		let g = h.indexOf("#");
		if (g >= 0 && (h = h.slice(0, g).trim()), h === "") continue;
		let _ = h.split(/\s+/), v = _[0];
		if (/^[-+.\d]/.test(v)) {
			if (!p) {
				if (p = !0, r === null && a === null) return M(i("Table data starts on line {line} before LUT_1D_SIZE or LUT_3D_SIZE", { line: t }));
				d = new Float64Array(3 * ((r ?? 0) + (a ?? 0) ** 3));
			}
			let e = ce(_, t, null);
			if (typeof e == "string") return M(e);
			if (f + 3 > d.length) return M(i("The table has more entries than its size calls for (line {line})", { line: t }));
			d[f++] = e[0], d[f++] = e[1], d[f++] = e[2];
			continue;
		}
		if (!/^[A-Z][A-Z0-9_]*$/.test(v)) return M(i("Line {line} isn't a keyword or a table entry: \"{text}\"", {
			line: t,
			text: h.slice(0, 40)
		}));
		if (p) return M(i("{keyword} on line {line} comes after the table data", {
			keyword: v,
			line: t
		}));
		if (u.has(v)) return M(i("{keyword} is given twice (line {line})", {
			keyword: v,
			line: t
		}));
		u.add(v);
		let y = _.slice(1);
		switch (v) {
			case "LUT_1D_SIZE": {
				let e = ue(y, t, v, te);
				if (typeof e == "string") return M(e);
				r = e;
				break;
			}
			case "LUT_3D_SIZE": {
				let e = ue(y, t, v, se);
				if (typeof e == "string") return M(e);
				a = e;
				break;
			}
			case "DOMAIN_MIN":
			case "DOMAIN_MAX": {
				let e = ce(y, t, v);
				if (typeof e == "string") return M(e);
				v === "DOMAIN_MIN" ? o = e : s = e;
				break;
			}
			case "LUT_1D_INPUT_RANGE":
			case "LUT_3D_INPUT_RANGE": {
				let e = le(y, t, v);
				if (typeof e == "string") return M(e);
				v === "LUT_1D_INPUT_RANGE" ? c = e : l = e;
				break;
			}
			case "LUT_IN_VIDEO_RANGE":
			case "LUT_OUT_VIDEO_RANGE": return M(i("{keyword} (line {line}): video-range LUTs aren't supported", {
				keyword: v,
				line: t
			}));
		}
	}
	if (r === null && a === null) return M(i("The file names no LUT_1D_SIZE or LUT_3D_SIZE"));
	if (c && r === null) return M(i("LUT_1D_INPUT_RANGE is given without a 1D table"));
	if (l && a === null) return M(i("LUT_3D_INPUT_RANGE is given without a 3D table"));
	let h = o ?? [
		0,
		0,
		0
	], g = s ?? [
		1,
		1,
		1
	];
	for (let e = 0; e < 3; e++) if (!(h[e] < g[e])) return M(i("DOMAIN_MIN must be below DOMAIN_MAX in every channel"));
	let _ = (r ?? 0) + (a ?? 0) ** 3, v = f / 3;
	if (v !== _) return M(i(r && a ? "The table has {count} entries where its sizes call for {expected}" : "The table has {count} entries where its size calls for {expected}", {
		count: v,
		expected: _
	}));
	let y = (e, t, n, r) => ({
		size: e,
		lo: r ? [
			r[0],
			r[0],
			r[0]
		] : [...h],
		hi: r ? [
			r[1],
			r[1],
			r[1]
		] : [...g],
		data: d.slice(3 * t, 3 * (t + n))
	}), b = r === null ? null : y(r, 0, r, c), x = a === null ? null : y(a, r ?? 0, a ** 3, l), S = "red-fastest";
	return x && de(x.data, x.size) && (x = {
		...x,
		data: fe(x.data, x.size)
	}, S = "blue-fastest"), {
		ok: !0,
		lut: {
			title: n || t,
			shaper: b,
			cube: x
		},
		axisOrder: S
	};
}
var P = (e) => {
	let t = (Math.abs(e) < 5e-7 ? 0 : e).toFixed(6);
	return t === "-0.000000" ? "0.000000" : t;
};
function me(e, t = []) {
	if (e.shaper && e.cube) throw Error("writeCube writes one table");
	let n = e.cube ?? e.shaper;
	if (!n) throw Error("a LUT without a table");
	let r = t.map((e) => `# ${e}`);
	r.push(`TITLE "${e.title.replace(/"/g, "'")}"`), r.push(e.cube ? `LUT_3D_SIZE ${n.size}` : `LUT_1D_SIZE ${n.size}`), r.push(`DOMAIN_MIN ${n.lo.map(P).join(" ")}`), r.push(`DOMAIN_MAX ${n.hi.map(P).join(" ")}`);
	for (let e = 0; e < n.data.length; e += 3) r.push(`${P(n.data[e])} ${P(n.data[e + 1])} ${P(n.data[e + 2])}`);
	return `${r.join("\n")}\n`;
}
function he(e, t) {
	if (e !== t) return null;
	for (let t = 2; t <= 16; t++) if (t ** 3 === e) return t;
	return null;
}
var ge = .3;
function _e(e, t) {
	let n = e.width * e.height, r = (e, n) => Math.floor(e / t ** n) % t, i = 0;
	for (let t = 0; t < 3; t++) for (let a = 0; a < 3; a++) {
		let o = 0, s = 0, c = 0, l = 0, u = 0;
		for (let i = 0; i < n; i++) {
			let n = r(i, t), d = e.data[3 * i + a];
			o += n, s += d, c += n * n, l += d * d, u += n * d;
		}
		let d = c - o * o / n, f = l - s * s / n;
		d > 0 && f > 0 && (i = Math.max(i, Math.abs((u - o * s / n) / Math.sqrt(d * f))));
	}
	return i;
}
function ve(e, t) {
	let n = he(e.width, e.height);
	if (n === null) return {
		ok: !1,
		error: i("A {width} × {height} image isn't a HaldCLUT: it must be square, {min} to {max} pixels a side, a whole number cubed", {
			width: e.width,
			height: e.height,
			min: 8,
			max: 4096
		})
	};
	let r = n * n;
	for (let t = 0; t < e.data.length; t++) if (!Number.isFinite(e.data[t])) return {
		ok: !1,
		error: i("The image has pixels that aren't numbers")
	};
	if (_e(e, r) < ge) return {
		ok: !1,
		error: i("The image is the size of a HaldCLUT, but its pixels don't follow a HaldCLUT's colour grid")
	};
	let a;
	if (r <= 65) {
		let t = new Float64Array(e.data.length);
		for (let n = 0; n < t.length; n++) t[n] = e.data[n] / e.scale;
		a = {
			size: r,
			lo: [
				0,
				0,
				0
			],
			hi: [
				1,
				1,
				1
			],
			data: t
		};
	} else a = ae(65, (t, n, i) => j(e.data, r, [
		t,
		n,
		i
	], e.scale).value);
	return {
		ok: !0,
		lut: {
			title: t,
			shaper: null,
			cube: a
		},
		level: n
	};
}
function ye(e, t) {
	if (e.size !== t * t) throw Error(`a level ${t} HaldCLUT needs ${t * t} nodes an axis`);
	let n = new Uint16Array(e.data.length);
	for (let t = 0; t < n.length; t++) n[t] = Math.round(Math.min(Math.max(e.data[t], 0), 1) * 65535);
	return n;
}
//#endregion
//#region src/zlib.ts
async function be(e, t) {
	let n = t.writable.getWriter(), r = n.write(e).then(() => n.close()), i = t.readable.getReader(), a = [], o = 0;
	for (;;) {
		let { done: e, value: t } = await i.read();
		if (e) break;
		a.push(t), o += t.length;
	}
	await r;
	let s = new Uint8Array(o), c = 0;
	for (let e of a) s.set(e, c), c += e.length;
	return s;
}
var xe = (e) => be(e, new DecompressionStream("deflate")), Se = (e) => be(e, new CompressionStream("deflate")), F = null;
function Ce(e, t = 0, n = e.length) {
	if (!F) {
		F = /* @__PURE__ */ new Uint32Array(256);
		for (let e = 0; e < 256; e++) {
			let t = e;
			for (let e = 0; e < 8; e++) t = t & 1 ? 3988292384 ^ t >>> 1 : t >>> 1;
			F[e] = t >>> 0;
		}
	}
	let r = 4294967295;
	for (let i = t; i < n; i++) r = F[(r ^ e[i]) & 255] ^ r >>> 8;
	return (r ^ 4294967295) >>> 0;
}
//#endregion
//#region src/png.ts
var we = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
], Te = {
	0: 1,
	2: 3,
	3: 1,
	4: 2,
	6: 4
}, I = (e, t) => (e[t] << 24 | e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]) >>> 0;
function Ee(e, t, n) {
	let r = e + t - n, i = Math.abs(r - e), a = Math.abs(r - t), o = Math.abs(r - n);
	return i <= a && i <= o ? e : a <= o ? t : n;
}
function De(e, t, n, r) {
	let a = new Uint8Array(t * n);
	for (let o = 0; o < t; o++) {
		let t = e[o * (n + 1)], s = o * (n + 1) + 1, c = o * n, l = c - n;
		for (let u = 0; u < n; u++) {
			let n = e[s + u], d = u >= r ? a[c + u - r] : 0, f = o > 0 ? a[l + u] : 0, p = u >= r && o > 0 ? a[l + u - r] : 0;
			switch (t) {
				case 0:
					a[c + u] = n;
					break;
				case 1:
					a[c + u] = n + d;
					break;
				case 2:
					a[c + u] = n + f;
					break;
				case 3:
					a[c + u] = n + (d + f >> 1);
					break;
				case 4:
					a[c + u] = n + Ee(d, f, p);
					break;
				default: throw Error(i("row {row} has an unknown filter ({filter})", {
					row: o + 1,
					filter: t
				}));
			}
		}
	}
	return a;
}
function Oe(e) {
	return we.every((t, n) => e[n] === t);
}
async function ke(e) {
	if (!Oe(e)) throw Error(i("it isn't a PNG file"));
	let t = 8, n = 0, r = 0, a = 0, o = -1, s = null, c = [], l = !1;
	for (; t + 12 <= e.length;) {
		let u = I(e, t), d = String.fromCharCode(e[t + 4], e[t + 5], e[t + 6], e[t + 7]), f = t + 8, p = f + u;
		if (p + 4 > e.length) throw Error(i("the {chunk} chunk is cut short", { chunk: d }));
		if (Ce(e, t + 4, p) !== I(e, p)) throw Error(i("the {chunk} chunk is damaged (checksum)", { chunk: d }));
		let m = e.subarray(f, p);
		if (d === "IHDR") {
			if (n = I(m, 0), r = I(m, 4), a = m[8], o = m[9], m[10] !== 0 || m[11] !== 0) throw Error(i("it uses an unknown compression or filter method"));
			if (m[12] !== 0) throw Error(i("interlaced PNGs aren't supported; save it without interlacing"));
		} else if (d === "PLTE") s = m.slice();
		else if (d === "IDAT") c.push(m);
		else if (d === "IEND") {
			l = !0;
			break;
		} else if (d.charCodeAt(0) < 97) throw Error(i("it has a chunk this reader doesn't know ({chunk})", { chunk: d }));
		t = p + 4;
	}
	if (!l) throw Error(i("the file is cut short"));
	if (n === 0 || r === 0) throw Error(i("it has no image header"));
	let u = Te[o];
	if (u === void 0) throw Error(i("it has an unknown colour type ({type})", { type: o }));
	if (o === 0 || o === 4) throw Error(i("it is greyscale: a HaldCLUT needs colour"));
	if (o === 3 ? a !== 8 : a !== 8 && a !== 16) throw Error(i("{bits}-bit samples of this colour type aren't supported", { bits: a }));
	if (o === 3 && !s) throw Error(i("its palette is missing"));
	let d = c.reduce((e, t) => e + t.length, 0), f = new Uint8Array(d), p = 0;
	for (let e of c) f.set(e, p), p += e.length;
	let m;
	try {
		m = await xe(f);
	} catch {
		throw Error(i("its image data is damaged"));
	}
	let h = a / 8 * u, g = n * h;
	if (m.length < r * (g + 1)) throw Error(i("its image data is cut short"));
	let _ = De(m, r, g, h), v = n * r;
	if (a === 16) {
		let e = new Uint16Array(v * 3);
		for (let t = 0; t < v; t++) {
			let n = t * h;
			for (let r = 0; r < 3; r++) e[3 * t + r] = _[n + 2 * r] << 8 | _[n + 2 * r + 1];
		}
		return {
			width: n,
			height: r,
			data: e,
			scale: 65535
		};
	}
	let y = new Uint8Array(v * 3);
	for (let e = 0; e < v; e++) if (s) {
		let t = _[e] * 3;
		if (t + 3 > s.length) throw Error(i("a pixel names a colour the palette doesn't have"));
		y.set(s.subarray(t, t + 3), 3 * e);
	} else {
		let t = e * h;
		y[3 * e] = _[t], y[3 * e + 1] = _[t + 1], y[3 * e + 2] = _[t + 2];
	}
	return {
		width: n,
		height: r,
		data: y,
		scale: 255
	};
}
function L(e, t) {
	let n = new Uint8Array(12 + t.length), r = new DataView(n.buffer);
	r.setUint32(0, t.length);
	for (let t = 0; t < 4; t++) n[4 + t] = e.charCodeAt(t);
	return n.set(t, 8), r.setUint32(8 + t.length, Ce(n, 4, 8 + t.length)), n;
}
async function Ae(e, t, n) {
	let r = e * 6, i = new Uint8Array(t * (r + 1));
	for (let a = 0; a < t; a++) {
		let t = a * (r + 1);
		for (let r = 0; r < e * 3; r++) {
			let o = n[a * e * 3 + r];
			i[t + 1 + 2 * r] = o >> 8, i[t + 2 + 2 * r] = o & 255;
		}
	}
	let a = /* @__PURE__ */ new Uint8Array(13), o = new DataView(a.buffer);
	o.setUint32(0, e), o.setUint32(4, t), a[8] = 16, a[9] = 2;
	let s = [
		Uint8Array.from(we),
		L("IHDR", a),
		L("IDAT", await Se(i)),
		L("IEND", /* @__PURE__ */ new Uint8Array())
	], c = new Uint8Array(s.reduce((e, t) => e + t.length, 0)), l = 0;
	for (let e of s) c.set(e, l), l += e.length;
	return c;
}
//#endregion
//#region src/export-file.ts
var R = [
	{
		id: "cube-17",
		label: ".cube, 17 points",
		size: 17,
		hald: 0
	},
	{
		id: "cube-33",
		label: ".cube, 33 points",
		size: 33,
		hald: 0
	},
	{
		id: "cube-65",
		label: ".cube, 65 points",
		size: 65,
		hald: 0
	},
	{
		id: "hald-8",
		label: "HaldCLUT PNG, level 8",
		size: 64,
		hald: 8
	}
], je = (e) => R.find((t) => t.id === e) ?? R[1];
function Me(e) {
	let t = e.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
	return t === "" ? "Look" : t.slice(0, 120);
}
async function Ne(e, t, n, r) {
	let i = Me(n);
	if (t.hald) {
		let n = await Ae(t.hald ** 3, t.hald ** 3, ye(e, t.hald));
		return {
			blob: new Blob([n], { type: "image/png" }),
			fileName: `${i}.png`
		};
	}
	let a = ["Made with LUT Tools for Safelight.", "Input and output: sRGB."];
	r.length > 0 && a.push(`Left out (not colour operations): ${r.join(", ")}.`);
	let o = me({
		title: n,
		shaper: null,
		cube: e
	}, a);
	return {
		blob: new Blob([o], { type: "text/plain" }),
		fileName: `${i}.cube`
	};
}
function Pe(e, t) {
	let n = URL.createObjectURL(e), r = document.createElement("a");
	r.href = n, r.download = t, document.body.appendChild(r), r.click(), r.remove(), setTimeout(() => URL.revokeObjectURL(n), 1e4);
}
//#endregion
//#region src/params.ts
var z = "lut-tools", B = `${z}.look`, V = `${z}.bake`, Fe = [
	"active",
	"lut",
	"sig",
	"strength",
	"inEnc",
	"outEnc",
	"kind",
	"n3",
	"n1",
	"lo3",
	"hi3",
	"lo1",
	"hi1",
	"range3",
	"range1"
], H = (e) => `${B}.${e}`, U = `${B}.name`, W = "atlas", Ie = `${B}.${W}`;
function Le(e) {
	return [Math.floor(e / 65536), e % 65536];
}
var Re = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0 && e <= 65535;
function ze(e) {
	return !Array.isArray(e) || e.length !== 2 || !Re(e[0]) || !Re(e[1]) || e[0] > 32767 ? 0 : e[0] * 65536 + e[1];
}
var Be = {
	strength: 1,
	inEnc: 0,
	outEnc: 0
};
function Ve(e, t, n, r, i) {
	return {
		[H("active")]: +(i.strength > 0),
		[H("lut")]: Le(e),
		[H("sig")]: Le(t),
		[H("strength")]: i.strength,
		[H("inEnc")]: i.inEnc,
		[H("outEnc")]: i.outEnc,
		[H("kind")]: n.kind,
		[H("n3")]: n.n3,
		[H("n1")]: n.n1,
		[H("lo3")]: [...n.lo3],
		[H("hi3")]: [...n.hi3],
		[H("lo1")]: [...n.lo1],
		[H("hi1")]: [...n.hi1],
		[H("range3")]: [...n.range3],
		[H("range1")]: [...n.range1],
		[U]: r,
		[Ie]: f(d(e))
	};
}
function He() {
	let e = {
		[U]: void 0,
		[Ie]: void 0
	};
	for (let t of Fe) e[H(t)] = void 0;
	return e;
}
function Ue(e, t) {
	return {
		[H("strength")]: t.strength,
		[H("inEnc")]: t.inEnc,
		[H("outEnc")]: t.outEnc,
		[H("active")]: +(e !== 0 && t.strength > 0)
	};
}
var We = (e, t) => typeof e == "number" && Number.isFinite(e) ? e : t;
function Ge(e) {
	let n = e(H("inEnc")), r = e(H("outEnc")), i = e(U);
	return {
		key: ze(e(H("lut"))),
		sig: ze(e(H("sig"))),
		name: typeof i == "string" ? i : null,
		settings: {
			strength: Math.min(1, Math.max(0, We(e(H("strength")), 1))),
			inEnc: t(n) ? n : 0,
			outEnc: t(r) ? r : 0
		}
	};
}
//#endregion
//#region src/stage.ts
var Ke = { options: e.map((e) => e.label) }, qe = [
	{
		key: "active",
		glslType: "int",
		default: 0
	},
	{
		key: "lut",
		glslType: "vec2",
		default: [0, 0]
	},
	{
		key: "sig",
		glslType: "vec2",
		default: [0, 0]
	},
	{
		key: "strength",
		glslType: "float",
		default: Be.strength,
		range: {
			min: 0,
			max: 1
		},
		label: "Strength",
		display: {
			scale: 100,
			unit: "%",
			decimals: 0
		}
	},
	{
		key: "inEnc",
		glslType: "int",
		default: Be.inEnc,
		label: "Input encoding",
		display: Ke
	},
	{
		key: "outEnc",
		glslType: "int",
		default: Be.outEnc,
		label: "Output encoding",
		display: Ke
	},
	{
		key: "kind",
		glslType: "int",
		default: 0
	},
	{
		key: "n3",
		glslType: "int",
		default: 2
	},
	{
		key: "n1",
		glslType: "float",
		default: 2
	},
	{
		key: "lo3",
		glslType: "vec3",
		default: [
			0,
			0,
			0
		]
	},
	{
		key: "hi3",
		glslType: "vec3",
		default: [
			1,
			1,
			1
		]
	},
	{
		key: "lo1",
		glslType: "vec3",
		default: [
			0,
			0,
			0
		]
	},
	{
		key: "hi1",
		glslType: "vec3",
		default: [
			1,
			1,
			1
		]
	},
	{
		key: "range3",
		glslType: "vec2",
		default: [0, 1]
	},
	{
		key: "range1",
		glslType: "vec2",
		default: [0, 1]
	}
], Je = `${c}`, Ye = `
highp ivec2 ltTexel(highp int i) { return ivec2(i % ${Je}, i / ${Je}); }

highp uint ltWord(highp int i) {
  highp uvec4 b = uvec4(texelFetch(${W}, ltTexel(i), 0) * 255.0 + 0.5);
  return b.r | (b.g << 8u) | (b.b << 16u) | (b.a << 24u);
}

highp uint ltId(highp vec2 halves) {
  highp uint hi = uint(halves.x);
  highp uint lo = uint(halves.y);
  return (hi << 16u) | lo;
}

highp int ltFind(highp vec2 key, highp vec2 sig) {
  highp uint want = ltId(key);
  if (textureSize(${W}, 0).x != ${Je} || want == 0u) return -1;
  highp uint slots = ltWord(0);
  if (slots < 8u) return -1;
  highp uint mask = slots - 1u;
  for (int p = 0; p < 4; p++) {
    highp int s = int((want + uint(p)) & mask);
    highp uint id = ltWord(1 + 3 * s);
    if (id == want) return ltWord(3 + 3 * s) == ltId(sig) ? int(ltWord(2 + 3 * s)) : -1;
    if (id == 0u) return -1;
  }
  return -1;
}

float ltShaper(highp int base, highp int m, int ch, float x, vec2 range) {
  float p = clamp(x, 0.0, 1.0) * float(m - 1);
  highp int i = min(int(p), m - 2);
  float f = p - float(i);
  vec4 t = floor(texelFetch(${W}, ltTexel(base + ch * (m - 1) + i), 0) * 255.0 + 0.5);
  return range.x + mix(t.r * 256.0 + t.g, t.b * 256.0 + t.a, f) * ((range.y - range.x) / 65535.0);
}

vec3 ltNode(highp int base, highp int n, highp ivec3 i, vec2 range) {
  highp int t = base + 2 * (i.x + n * (i.y + n * i.z));
  vec3 hi = floor(texelFetch(${W}, ltTexel(t), 0).rgb * 255.0 + 0.5);
  vec3 lo = floor(texelFetch(${W}, ltTexel(t + 1), 0).rgb * 255.0 + 0.5);
  return range.x + (hi * 256.0 + lo) * ((range.y - range.x) / 65535.0);
}

vec3 ltCube(highp int base, highp int n, vec3 u, vec2 range) {
  vec3 p = clamp(u, 0.0, 1.0) * float(n - 1);
  highp ivec3 i = min(ivec3(p), ivec3(n - 2));
  vec3 f = p - vec3(i);
  ivec3 o1;
  ivec3 o2;
  vec3 w;
  if (f.x >= f.y) {
    if (f.y >= f.z) { o1 = ivec3(1, 0, 0); o2 = ivec3(1, 1, 0); w = f.xyz; }
    else if (f.x >= f.z) { o1 = ivec3(1, 0, 0); o2 = ivec3(1, 0, 1); w = f.xzy; }
    else { o1 = ivec3(0, 0, 1); o2 = ivec3(1, 0, 1); w = f.zxy; }
  } else {
    if (f.z >= f.y) { o1 = ivec3(0, 0, 1); o2 = ivec3(0, 1, 1); w = f.zyx; }
    else if (f.z >= f.x) { o1 = ivec3(0, 1, 0); o2 = ivec3(0, 1, 1); w = f.yzx; }
    else { o1 = ivec3(0, 1, 0); o2 = ivec3(1, 1, 0); w = f.yxz; }
  }
  vec3 c0 = ltNode(base, n, i, range);
  vec3 c1 = ltNode(base, n, i + o1, range);
  vec3 c2 = ltNode(base, n, i + o2, range);
  vec3 c3 = ltNode(base, n, i + ivec3(1), range);
  return c0 + w.x * (c1 - c0) + w.y * (c2 - c1) + w.z * (c3 - c2);
}

vec3 ltDecode(vec3 v, int enc) {
  vec3 a = abs(v);
  vec3 l = a;
  if (enc == 0) l = mix(pow((a + 0.055) / 1.055, vec3(2.4)), a / 12.92, vec3(lessThanEqual(a, vec3(0.04045))));
  else if (enc == 1) l = pow(max(a, vec3(1e-30)), vec3(2.4));
  else if (enc == 2) l = pow(max(a, vec3(1e-30)), vec3(2.2));
  return sign(v) * l;
}

vec3 ltEncode(vec3 v, int enc) {
  vec3 a = abs(v);
  vec3 e = a;
  if (enc == 0) e = mix(1.055 * pow(max(a, vec3(1e-30)), vec3(1.0 / 2.4)) - 0.055, a * 12.92, vec3(lessThanEqual(a, vec3(0.0031308))));
  else if (enc == 1) e = pow(max(a, vec3(1e-30)), vec3(1.0 / 2.4));
  else if (enc == 2) e = pow(max(a, vec3(1e-30)), vec3(1.0 / 2.2));
  return sign(v) * e;
}
`, Xe = "\nif (active != 0 && strength > 0.0) {\n  highp int base = ltFind(lut, sig);\n  if (base >= 0) {\n    highp int m1 = int(n1);\n    vec3 light = ltDecode(c, 0);\n    vec3 e = inEnc == 0 ? c : ltEncode(light, inEnc);\n    bool shaped = (kind & 1) != 0;\n    vec3 ec = shaped ? clamp(e, lo1, hi1) : clamp(e, lo3, hi3);\n    vec3 v = ec;\n    if (shaped) {\n      vec3 x = (ec - lo1) / (hi1 - lo1);\n      v = vec3(ltShaper(base, m1, 0, x.x, range1), ltShaper(base, m1, 1, x.y, range1), ltShaper(base, m1, 2, x.z, range1));\n    }\n    if ((kind & 2) != 0) {\n      highp int base3 = base + (shaped ? 3 * (m1 - 1) : 0);\n      v = ltCube(base3, n3, (clamp(v, lo3, hi3) - lo3) / (hi3 - lo3), range3);\n    }\n    vec3 graded = v;\n    if (outEnc != 0 || any(notEqual(e, ec))) graded = ltEncode(ltDecode(v, outEnc) + (light - ltDecode(ec, inEnc)), 0);\n    c = mix(c, graded, strength);\n  }\n}\n";
function Ze() {
	return {
		id: B,
		name: "LUT",
		phase: "display-adjust",
		priority: 900,
		space: { encoding: "perceptual" },
		uniforms: qe.map((e) => ({ ...e })),
		textures: [{
			key: W,
			kind: "lut",
			format: "rgba8"
		}],
		helpers: Ye,
		glsl: Xe,
		dormantWhen: { active: 0 }
	};
}
var G = (e) => `${V}.${e}`, Qe = "\nvec3 ltGridLight(vec3 g) {\n  return mix(pow((g + 0.055) / 1.055, vec3(2.4)), g / 12.92, vec3(lessThanEqual(g, vec3(0.04045))));\n}\n", $e = "\nif (bake != 0) {\n  highp ivec2 cells = gridCells;\n  highp ivec2 cell = clamp(ivec2(vUv * vec2(cells)), ivec2(0), cells - 1);\n  highp int k = int(gridStart) + cell.y * cells.x + cell.x;\n  highp int n = gridSize;\n  vec3 g = vec3(0.0);\n  if (k < n * n * n) g = vec3(float(k % n), float((k / n) % n), float(k / (n * n))) * (gridTop / float(n - 1));\n  lin = ltGridLight(g);\n}\n";
function et() {
	return {
		id: V,
		name: "LUT export grid",
		phase: "decode",
		priority: 0,
		uniforms: [
			{
				key: "bake",
				glslType: "int",
				default: 0
			},
			{
				key: "gridSize",
				glslType: "int",
				default: 2
			},
			{
				key: "gridCells",
				glslType: "ivec2",
				default: [1, 1]
			},
			{
				key: "gridStart",
				glslType: "float",
				default: 0
			},
			{
				key: "gridTop",
				glslType: "float",
				default: 1
			}
		],
		helpers: Qe,
		glsl: $e,
		dormantWhen: { bake: 0 },
		presetScope: "per-image"
	};
}
//#endregion
//#region src/bake.ts
var tt = .99, nt = [
	"highlights",
	"shadows",
	"highlightDetail",
	"shadowDetail",
	"texture",
	"clarity",
	"dehaze",
	"sharpening",
	"luminanceNR",
	"colorNR"
], rt = [
	"vignette",
	"grain",
	"masks",
	"retouch",
	"crop",
	"straighten",
	"transform",
	"uprightMode",
	"guidedLines"
], it = /\b(srcUv|sensorUv|vUv|gl_FragCoord|uImage|readSource|stageResult|uImageAspect|rawLuma|lumaLod|uViewport)\b/, at = /\b(readSource|fetchInput)\b/, ot = /\b(readPrev|readPrev4|fetchPrev4)\b/, st = (e) => `${e.glsl}\n${e.helpers ?? ""}`;
function ct(e) {
	if (e.phase === "geometry") return !0;
	let t = e.passes ?? [];
	return t.some((e) => at.test(st(e))) || t.length > 0 && ot.test(st(t[0])) || (e.textures ?? []).some((e) => e.kind === "coverage" || e.kind === "paint" || e.kind === "atlas") ? !0 : it.test(e.glsl) || it.test(e.helpers ?? "");
}
var lt = (e, t) => JSON.stringify(e) !== JSON.stringify(t);
function ut(e) {
	let t = {};
	for (let e of nt) t[e] = 0;
	for (let n of rt) Object.assign(t, { [n]: e[n] });
	return t.vignette = {
		...e.vignette,
		amount: 0
	}, t.grain = {
		...e.grain,
		amount: 0
	}, t;
}
function dt(e, t) {
	let n = ut(t.normalizeParams({ processVersion: e.params.processVersion })), r = [];
	for (let i of Object.keys(n)) {
		if (!lt(e.params[i], n[i])) continue;
		let a = t.summarize({ [i]: e.params[i] }), o = (a.length > 0 ? a : t.summarize({ [i]: n[i] }))[0]?.label;
		o && !r.includes(o) && r.push(o);
	}
	let i = { ...e.bag };
	for (let n of e.stages) {
		if (n.id === "lut-tools.bake" || n.extensionId === "lut-tools" || t.isOfficial(n.extensionId) || !ct(n)) continue;
		let e = !1;
		for (let t of [...n.uniforms, ...(n.passes ?? []).flatMap((e) => e.uniforms ?? [])]) {
			let r = `${n.id}.${t.key}`;
			r in i && lt(i[r], t.default) && (e = !0), i[r] = t.default;
		}
		for (let t of n.textures ?? []) if (t.kind === "coverage" || t.kind === "paint") {
			let r = `${n.id}.${t.key}`;
			Array.isArray(i[r]) && i[r].length > 0 && (e = !0), delete i[r];
		}
		e && !r.includes(n.name) && r.push(n.name);
	}
	let a = t.normalizeParams({
		temperature: e.asShotTemperature,
		processVersion: e.params.processVersion
	});
	return {
		edit: {
			params: {
				...e.params,
				...n
			},
			bag: i
		},
		plain: {
			params: {
				...a,
				...n
			},
			bag: {}
		},
		leftOut: r
	};
}
function ft(e, t) {
	return {
		cellsX: Math.max(1, Math.floor(e / 3)),
		cellsY: Math.max(1, Math.floor(t / 3))
	};
}
function pt(e, t, n) {
	return {
		[G("bake")]: 1,
		[G("gridSize")]: e,
		[G("gridCells")]: [t.cellsX, t.cellsY],
		[G("gridStart")]: n,
		[G("gridTop")]: tt
	};
}
function mt(e, t) {
	let n = tt / (t - 1);
	return [
		e % t * n,
		Math.floor(e / t) % t * n,
		Math.floor(e / (t * t)) * n
	];
}
function ht(e, t, n) {
	let r = new Float64Array(3 * t.cellsX * t.cellsY);
	for (let i = 0; i < t.cellsY; i++) {
		let a = Math.floor((i + .5) * e.height / t.cellsY), o = n ? e.height - 1 - a : a;
		for (let n = 0; n < t.cellsX; n++) {
			let a = Math.floor((n + .5) * e.width / t.cellsX), s = 4 * (o * e.width + a), c = 3 * (i * t.cellsX + n);
			r[c] = e.data[s], r[c + 1] = e.data[s + 1], r[c + 2] = e.data[s + 2];
		}
	}
	return r;
}
function gt(e, t) {
	let [n, r, i, a, o, s, c, l, u] = e, d = n * (o * u - s * l) - r * (a * u - s * c) + i * (a * l - o * c);
	if (!Number.isFinite(d) || Math.abs(d) < 1e-300) return null;
	let f = 1 / d;
	return [
		(t[0] * (o * u - s * l) - r * (t[1] * u - s * t[2]) + i * (t[1] * l - o * t[2])) * f,
		(n * (t[1] * u - s * t[2]) - t[0] * (a * u - s * c) + i * (a * t[2] - t[1] * c)) * f,
		(n * (o * t[2] - t[1] * l) - r * (a * t[2] - t[1] * c) + t[0] * (a * l - o * c)) * f
	];
}
var _t = (e) => e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
function vt(e, t, n, r) {
	let i = [...r], a = j(e, t, i), o = [
		a.value[0] - n[0],
		a.value[1] - n[1],
		a.value[2] - n[2]
	], s = _t(o), c = 1e-9;
	for (let r = 0; r < 60 && s > 1e-16; r++) {
		let r = a.jac, l = Array(9), u = [
			0,
			0,
			0
		];
		for (let e = 0; e < 3; e++) {
			for (let t = 0; t < 3; t++) l[3 * e + t] = r[3 * e] * r[3 * t] + r[3 * e + 1] * r[3 * t + 1] + r[3 * e + 2] * r[3 * t + 2];
			u[e] = -(r[3 * e] * o[0] + r[3 * e + 1] * o[1] + r[3 * e + 2] * o[2]);
		}
		let d = !1;
		for (let r = 0; r < 12 && !d; r++) {
			let r = gt(l.map((e, t) => t % 4 == 0 ? e + c * (e + 1e-12) : e), u);
			if (r) {
				let l = [
					0,
					1,
					2
				].map((e) => Math.min(1.5, Math.max(-.5, i[e] + r[e]))), u = j(e, t, l), f = [
					u.value[0] - n[0],
					u.value[1] - n[1],
					u.value[2] - n[2]
				], p = _t(f);
				if (p < s) {
					i = l, a = u, o = f, s = p, c = Math.max(c * .1, 1e-12), d = !0;
					continue;
				}
			}
			c = Math.max(c * 10, 1e-6);
		}
		if (!d) break;
	}
	return {
		t: i,
		residual: Math.sqrt(s)
	};
}
async function yt(e, t, n, r) {
	let i = new Float64Array(3 * n ** 3), a = 0, o = 1 / tt;
	for (let s = 0; s < n; s++) {
		for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
			let l = [
				c / (n - 1),
				r / (n - 1),
				s / (n - 1)
			], { t: u, residual: d } = vt(e, n, l, [
				l[0] * o,
				l[1] * o,
				l[2] * o
			]), f = j(t, n, u).value, p = 3 * (c + n * (r + n * s));
			i[p] = f[0], i[p + 1] = f[1], i[p + 2] = f[2], d > a && (a = d);
		}
		r?.((s + 1) / n), await new Promise((e) => setTimeout(e, 0));
	}
	return {
		table: {
			size: n,
			lo: [
				0,
				0,
				0
			],
			hi: [
				1,
				1,
				1
			],
			data: i
		},
		worstResidual: a
	};
}
async function bt(e, t, n, r, a, o, s) {
	let c = r ** 3, l = a.cellsX * a.cellsY, u = new Float64Array(3 * c);
	for (let d = 0; d < c; d += l) {
		let f = await e(t, {
			...n,
			...pt(r, a, d)
		});
		if (!f) throw Error(i("the photo couldn't be rendered"));
		let p = ht(f, a, o);
		u.set(p.subarray(0, 3 * Math.min(l, c - d)), 3 * d), s();
	}
	return u;
}
function xt(e, t, n) {
	let r = (r) => {
		let i = ht(e, t, r), a = 0, o = Math.min(t.cellsX * t.cellsY, n ** 3);
		for (let e = 0; e < o; e++) {
			let t = mt(e, n);
			for (let n = 0; n < 3; n++) a += (i[3 * e + n] - t[n]) ** 2;
		}
		return a;
	};
	return r(!0) < r(!1);
}
async function St(e, t, n, r) {
	let a = await n(e.plain.params, {
		...e.plain.bag,
		...pt(t, {
			cellsX: 1,
			cellsY: 1
		}, 0)
	});
	if (!a) throw Error(i("the photo couldn't be rendered"));
	let o = ft(a.width, a.height), s = await n(e.plain.params, {
		...e.plain.bag,
		...pt(t, o, 0)
	});
	if (!s) throw Error(i("the photo couldn't be rendered"));
	let c = xt(s, o, t), l = Math.ceil(t ** 3 / (o.cellsX * o.cellsY)), u = 0, d = () => r(.6 * ++u / (2 * l)), f = await yt(await bt(n, e.plain.params, e.plain.bag, t, o, c, d), await bt(n, e.edit.params, e.edit.bag, t, o, c, d), t, (e) => r(.6 + .4 * e));
	return {
		table: f.table,
		leftOut: e.leftOut,
		worstResidual: f.worstResidual
	};
}
//#endregion
//#region src/tiff.ts
var K = {
	width: 256,
	height: 257,
	bits: 258,
	compression: 259,
	photometric: 262,
	stripOffsets: 273,
	samples: 277,
	rowsPerStrip: 278,
	stripBytes: 279,
	planar: 284,
	predictor: 317,
	tileWidth: 322,
	sampleFormat: 339
}, Ct = {
	1: 1,
	2: 1,
	3: 2,
	4: 4,
	5: 8,
	6: 1,
	7: 1,
	8: 2,
	9: 4,
	10: 8,
	11: 4,
	12: 8
};
function wt(e) {
	return e[0] === 73 && e[1] === 73 && e[2] === 42 && e[3] === 0 || e[0] === 77 && e[1] === 77 && e[2] === 0 && e[3] === 42;
}
function Tt(e, t) {
	let n = /* @__PURE__ */ new Int32Array(4096), r = /* @__PURE__ */ new Uint8Array(4096), a = /* @__PURE__ */ new Uint16Array(4096), o = /* @__PURE__ */ new Uint8Array(4096);
	for (let e = 0; e < 256; e++) n[e] = -1, r[e] = e, a[e] = 1, o[e] = e;
	let s = new Uint8Array(Math.max(t, 1)), c = 0, l = 0, u = 9, d = 258, f = -1, p = e.length * 8, m = () => {
		if (l + u > p) return 257;
		let t = 0;
		for (let n = 0; n < u; n++) {
			let r = l + n;
			t = t << 1 | e[r >> 3] >> 7 - (r & 7) & 1;
		}
		return l += u, t;
	}, h = (e) => {
		let t = a[e];
		if (c + t > s.length) {
			let e = new Uint8Array(Math.max(s.length * 2, c + t));
			e.set(s), s = e;
		}
		let i = e;
		for (let e = t - 1; e >= 0; e--) s[c + e] = r[i], i = n[i];
		c += t;
	}, g = (e, t) => {
		d >= 4096 || (n[d] = e, r[d] = t, a[d] = a[e] + 1, o[d] = o[e], d++, d === (1 << u) - 1 && u < 12 && u++);
	};
	for (;;) {
		let e = m();
		if (e === 257) break;
		if (e === 256) d = 258, u = 9, f = -1;
		else {
			if (f === -1) {
				if (e > 255) throw Error(i("its LZW data is damaged"));
				h(e);
			} else if (e < d) h(e), g(f, o[e]);
			else if (e === d) g(f, o[f]), h(e);
			else throw Error(i("its LZW data is damaged"));
			f = e;
		}
	}
	return s.subarray(0, c);
}
function Et(e, t) {
	let n = new Uint8Array(t), r = 0, i = 0;
	for (; i < e.length && r < t;) {
		let a = e[i++] << 24 >> 24;
		if (a >= 0) for (let o = 0; o <= a && r < t; o++) n[r++] = e[i++];
		else if (a !== -128) {
			let o = e[i++];
			for (let e = 0; e < 1 - a && r < t; e++) n[r++] = o;
		}
	}
	return n;
}
async function Dt(e) {
	if (!wt(e)) throw Error(i("it isn't a TIFF file"));
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e[0] === 73, r = (e) => t.getUint16(e, n), a = (e) => t.getUint32(e, n), o = a(4);
	if (o + 2 > e.length) throw Error(i("the file is cut short"));
	let s = r(o), c = /* @__PURE__ */ new Map();
	for (let t = 0; t < s; t++) {
		let n = o + 2 + 12 * t;
		if (n + 12 > e.length) throw Error(i("the file is cut short"));
		let s = r(n), l = r(n + 2), u = a(n + 4), d = Ct[l] ?? 0;
		if (l !== 3 && l !== 4) continue;
		let f = d * u <= 4 ? n + 8 : a(n + 8);
		if (f + d * u > e.length) throw Error(i("the file is cut short"));
		let p = [];
		for (let e = 0; e < u; e++) p.push(l === 3 ? r(f + 2 * e) : a(f + 4 * e));
		c.set(s, p);
	}
	let l = (e, t) => {
		let n = c.get(e)?.[0] ?? t;
		if (n === void 0) throw Error(i("it lacks a required field (tag {tag})", { tag: e }));
		return n;
	}, u = l(K.width), d = l(K.height), f = l(K.samples, 1), p = c.get(K.bits) ?? [1], m = p[0], h = l(K.compression, 1), g = l(K.predictor, 1), _ = l(K.sampleFormat, 1);
	if (c.has(K.tileWidth)) throw Error(i("tiled TIFFs aren't supported; save it in strips"));
	if (l(K.planar, 1) !== 1) throw Error(i("TIFFs with separate colour planes aren't supported"));
	if (l(K.photometric, 2) !== 2 || f < 3) throw Error(i("it isn't an RGB image"));
	if (p.some((e) => e !== m)) throw Error(i("its channels have different bit depths"));
	let v = _ === 3 && m === 32 ? "float" : _ === 1 && (m === 8 || m === 16) ? "uint" : null;
	if (!v) throw Error(i(_ === 3 ? "{bits}-bit floating-point samples aren't supported" : "{bits}-bit integer samples aren't supported", { bits: m }));
	if (g !== 1 && (g !== 2 || v !== "uint")) throw Error(i("its predictor isn't supported"));
	let y = c.get(K.stripOffsets), b = c.get(K.stripBytes);
	if (!y || !b || y.length !== b.length) throw Error(i("its strips are missing"));
	let x = Math.min(l(K.rowsPerStrip, d), d), S = m / 8, C = u * f * S, w = new Uint8Array(C * d);
	for (let t = 0; t < y.length; t++) {
		let n = Math.min(x, d - t * x);
		if (n <= 0) break;
		let r = n * C;
		if (y[t] + b[t] > e.length) throw Error(i("a strip runs past the end of the file"));
		let a = e.subarray(y[t], y[t] + b[t]), o;
		if (h === 1) o = a;
		else if (h === 5) o = Tt(a, r);
		else if (h === 8 || h === 32946) try {
			o = await xe(a);
		} catch {
			throw Error(i("its Deflate data is damaged"));
		}
		else if (h === 32773) o = Et(a, r);
		else throw Error(i("its compression ({compression}) isn't supported", { compression: h }));
		if (o.length < r) throw Error(i("a strip is cut short"));
		w.set(o.subarray(0, r), t * x * C);
	}
	let T = u * d, E = new DataView(w.buffer);
	if (v === "float") {
		let e = new Float32Array(T * 3);
		for (let t = 0; t < T; t++) for (let r = 0; r < 3; r++) e[3 * t + r] = E.getFloat32((t * f + r) * 4, n);
		return {
			width: u,
			height: d,
			data: e,
			scale: 1
		};
	}
	let D = m === 16 ? new Uint16Array(T * f) : w;
	if (m === 16) for (let e = 0; e < D.length; e++) D[e] = E.getUint16(2 * e, n);
	if (g === 2) {
		let e = m === 16 ? 65535 : 255;
		for (let t = 0; t < d; t++) for (let n = 1; n < u; n++) for (let r = 0; r < f; r++) {
			let i = (t * u + n) * f + r;
			D[i] = D[i] + D[i - f] & e;
		}
	}
	let O = m === 16 ? new Uint16Array(T * 3) : new Uint8Array(T * 3);
	for (let e = 0; e < T; e++) for (let t = 0; t < 3; t++) O[3 * e + t] = D[e * f + t];
	return {
		width: u,
		height: d,
		data: O,
		scale: m === 16 ? 65535 : 255
	};
}
//#endregion
//#region src/read-file.ts
var Ot = [
	".cube",
	".png",
	".tif",
	".tiff",
	".jpg",
	".jpeg"
];
function kt(e) {
	let t = e.toLowerCase();
	return Ot.some((e) => t.endsWith(e));
}
var At = (e) => e[0] === 255 && e[1] === 216 && e[2] === 255;
function jt(e) {
	let t = e.split(/[\\/]/).pop() ?? e, n = t.lastIndexOf(".");
	return n > 0 ? t.slice(0, n) : t;
}
async function Mt(e) {
	let t = await crypto.subtle.digest("SHA-256", e);
	return [...new Uint8Array(t)].map((e) => e.toString(16).padStart(2, "0")).join("");
}
function Nt(e) {
	return e === null || e.data.every(Number.isFinite);
}
async function Pt(e, t, n) {
	let r = jt(e), a = [], o, s;
	if (e.toLowerCase().endsWith(".cube")) {
		let e;
		try {
			e = new TextDecoder("utf-8", { fatal: !0 }).decode(t);
		} catch {
			return {
				ok: !1,
				error: i("The file isn't text, so it can't be a .cube LUT")
			};
		}
		let n = pe(e, r);
		if (!n.ok) return n;
		o = n.lut, s = "cube", n.axisOrder === "blue-fastest" && a.push(i("Its entries run blue fastest; read in that order."));
	} else {
		let e;
		try {
			if (Oe(t)) e = await ke(t);
			else if (wt(t)) e = await Dt(t);
			else if (At(t)) e = await n(t);
			else return {
				ok: !1,
				error: i("The file isn't a .cube LUT or a PNG, TIFF or JPEG HaldCLUT")
			};
		} catch (e) {
			return {
				ok: !1,
				error: i("The image can't be read: {reason}", { reason: e instanceof Error ? e.message : String(e) })
			};
		}
		let c = ve(e, r);
		if (!c.ok) return c;
		o = c.lut, s = "hald", c.level * c.level > 65 && a.push(i("Level {level} is resampled to {size} nodes an axis.", {
			level: c.level,
			size: 65
		}));
	}
	return !Nt(o.shaper) || !Nt(o.cube) ? {
		ok: !1,
		error: i("The table holds values that aren't numbers")
	} : (o.cube && o.cube.size > 65 && (a.push(i("Its {nodes}-node table is resampled to {size} nodes an axis.", {
		nodes: o.cube.size,
		size: 65
	})), o = {
		...o,
		cube: oe(o.cube, 65)
	}), {
		ok: !0,
		lut: o,
		format: s,
		hash: await Mt(t),
		notes: a
	});
}
var Ft = async (e) => {
	let t = await createImageBitmap(new Blob([e], { type: "image/jpeg" }), {
		colorSpaceConversion: "none",
		premultiplyAlpha: "none"
	}), n = new OffscreenCanvas(t.width, t.height), r = n.getContext("2d");
	if (!r) throw Error(i("no canvas to decode it on"));
	r.drawImage(t, 0, 0);
	let a = r.getImageData(0, 0, t.width, t.height).data, o = new Uint8Array(t.width * t.height * 3);
	for (let e = 0; e < o.length / 3; e++) o[3 * e] = a[4 * e], o[3 * e + 1] = a[4 * e + 1], o[3 * e + 2] = a[4 * e + 2];
	return t.close(), {
		width: n.width,
		height: n.height,
		data: o,
		scale: 255
	};
}, It = (e) => e === "core" || e.startsWith("core.") || e === "safelight" || e.startsWith("safelight.");
async function Lt(e, t, n, r, a) {
	let o = e.stores.useDevelopStore.getState();
	if (o.photoId !== t.id) throw Error(i("the photo isn't open in Develop"));
	let s = await St(dt({
		params: o.params,
		bag: o.paramBag,
		stages: n,
		asShotTemperature: t.exif.colorTemperature
	}, {
		normalizeParams: (t) => e.develop.normalizeParams(t),
		summarize: (t) => e.presets.summarize(t),
		isOfficial: It
	}), r.size, (n, r) => e.develop.renderPhotoFloatFrame(t.id, n, {
		paramBag: r,
		point: "pre-output",
		space: {
			encoding: "perceptual",
			primaries: "rec709"
		}
	}), a), c = `${jt(t.filename)} look`;
	return {
		...await Ne(s.table, r, c, s.leftOut),
		leftOut: s.leftOut
	};
}
//#endregion
//#region src/rt.ts
var q, J;
function Rt(e) {
	J = e, q = e.react;
}
//#endregion
//#region src/styles.ts
var Y = "lut-tools", X = {
	toolbar: `${Y}-toolbar`,
	search: `${Y}-search`,
	empty: `${Y}-empty`,
	note: `${Y}-note`,
	warning: `${Y}-warning`,
	name: `${Y}-name`
}, zt = "overflow: hidden; text-overflow: ellipsis; white-space: nowrap;";
function Bt(e) {
	return `
:where(.${X.toolbar}) { margin-bottom: 0.5rem; display: flex; flex-wrap: wrap; gap: 0.25rem; }
:where(.${X.search}) { margin-bottom: 0.5rem; }
:where(.${X.name}) { min-width: 0; font-size: ${e.textSm}; color: ${e.textPrimary}; ${zt} }
:where(.${X.empty}) { font-size: ${e.textXs}; color: ${e.textMuted}; }
:where(.${X.note}) { font-size: ${e.textXs}; line-height: 1.375; color: ${e.textMuted}; }
:where(.${X.warning}) { border-radius: 0.25rem; background-color: ${e.surface2}; padding: 0.375rem 0.5rem; font-size: ${e.textXs}; line-height: 1.375; color: ${e.textSecondary}; }
`;
}
//#endregion
//#region src/Panel.tsx
function Vt(e) {
	return q.useSyncExternalStore(e.subscribe, e.revision);
}
function Ht(e, t) {
	if (e.key === 0) return { kind: "none" };
	let n = t.byKey(e.key);
	return n && n.sig === e.sig ? {
		kind: "applied",
		entry: n
	} : {
		kind: "missing",
		name: e.name
	};
}
function Ut(e, t) {
	let n = Ve(e.key, e.sig, e.layout, e.name, {
		strength: t,
		inEnc: e.inEnc,
		outEnc: e.outEnc
	});
	return delete n[U], n;
}
var Wt = (t) => e.map((e) => ({
	value: String(e.id),
	label: t(e.label)
}));
function Gt(e, t) {
	let n = t.trim().toLowerCase(), r = n ? e.filter((e) => e.name.toLowerCase().includes(n) || e.folder.toLowerCase().includes(n)) : e, i = /* @__PURE__ */ new Map();
	for (let e of r) {
		let t = i.get(e.folder);
		t ? t.push(e) : i.set(e.folder, [e]);
	}
	return [...i].map(([e, t]) => ({
		folder: e,
		items: t
	}));
}
async function Kt(e, t) {
	if (e.refused.length === 0 && e.notes.length === 0) return;
	let n = [];
	e.added.length > 0 && n.push(t("Added {count} LUTs.", { count: e.added.length }));
	for (let r of e.notes) n.push(t("{file}: {reason}", {
		file: r.name,
		reason: s(r.note, t)
	}));
	if (e.refused.length > 0) {
		n.push(t("{count} files weren't added:", { count: e.refused.length }));
		for (let r of e.refused.slice(0, 12)) n.push(t("{file}: {reason}", {
			file: r.name,
			reason: s(r.reason, t)
		}));
		e.refused.length > 12 && n.push(t("…and {count} more.", { count: e.refused.length - 12 }));
	}
	await J.ui.alertDialog({
		title: e.added.length > 0 ? t("LUTs added") : t("No LUTs added"),
		message: n.join("\n")
	});
}
function qt(e, t, n) {
	let r = J.stores.useDevelopStore((e) => e.photoId), { inEnc: i, outEnc: a } = t.settings, o = n.kind === "applied" ? n.entry.id : null, s = q.useRef(null);
	q.useEffect(() => {
		let n = s.current;
		s.current = {
			photoId: r,
			key: t.key,
			inEnc: i,
			outEnc: a
		}, n && o !== null && n.photoId === r && n.key === t.key && (n.inEnc !== i || n.outEnc !== a) && e.setEncodings(o, i, a);
	}, [
		e,
		r,
		t.key,
		i,
		a,
		o
	]);
}
function Jt({ library: n, look: r, state: i }) {
	qt(n, r, i);
	let { Select: a, Button: o, Field: s, Stack: c, Row: l } = J.ui, { Slider: u } = J.components, d = J.develop.useParamScope(), f = J.i18n.useT(), p = (e, t) => {
		d.setParams(Ue(r.key, e)), t && d.commit(t.label, { detail: t.detail });
	}, m = (n, i) => {
		let a = Number(i);
		if (!t(a)) return;
		let o = n === "inEnc" ? "Input" : "Output";
		p({
			...r.settings,
			[n]: a
		}, {
			label: "LUT encoding",
			detail: `${o} ${e[a].label}`
		});
	};
	return i.kind === "none" ? /* @__PURE__ */ q.createElement("p", { className: X.note }, f("No LUT on this photo.")) : /* @__PURE__ */ q.createElement(c, { gap: 6 }, i.kind === "missing" ? /* @__PURE__ */ q.createElement("div", {
		className: X.warning,
		role: "status"
	}, i.name ? f("“{name}” isn't in the LUT library, so the photo is drawn without it.", { name: i.name }) : f("This photo's LUT isn't in the LUT library, so the photo is drawn without it.")) : null, /* @__PURE__ */ q.createElement(l, {
		gap: 6,
		justify: "space-between"
	}, /* @__PURE__ */ q.createElement("span", { className: X.name }, i.kind === "applied" ? i.entry.name : i.name ?? f("Missing LUT")), /* @__PURE__ */ q.createElement(o, {
		size: "sm",
		variant: "ghost",
		onClick: () => {
			d.setParams(He()), d.commit("Remove LUT", { detail: (i.kind === "applied" ? i.entry.name : i.kind === "missing" ? i.name : null) ?? void 0 });
		}
	}, f("Remove"))), /* @__PURE__ */ q.createElement(u, {
		label: f("Strength"),
		value: Math.round(r.settings.strength * 100),
		min: 0,
		max: 100,
		step: 1,
		defaultValue: 100,
		onChange: (e) => p({
			...r.settings,
			strength: e / 100
		}, null),
		onCommit: () => d.commit("LUT strength", { detail: `Strength ${Math.round(r.settings.strength * 100)}%` })
	}), /* @__PURE__ */ q.createElement(s, { label: f("Input") }, /* @__PURE__ */ q.createElement(a, {
		title: f("The encoding the LUT expects. Most looks and film simulations expect sRGB."),
		ariaLabel: f("LUT input encoding"),
		value: String(r.settings.inEnc),
		options: Wt(f),
		onChange: (e) => m("inEnc", e)
	})), /* @__PURE__ */ q.createElement(s, { label: f("Output") }, /* @__PURE__ */ q.createElement(a, {
		title: f("The encoding the LUT produces."),
		ariaLabel: f("LUT output encoding"),
		value: String(r.settings.outEnc),
		options: Wt(f),
		onChange: (e) => m("outEnc", e)
	})));
}
var Yt = "data-lut-folder";
function Xt(e, t) {
	if (!(t instanceof Element)) return null;
	let n = t.closest("[aria-expanded]");
	return !n || !e.contains(n) ? null : n.querySelector(`[${Yt}]`)?.getAttribute(Yt) ?? null;
}
var Zt = {
	flex: "1 1 0%",
	minWidth: "max-content"
}, Qt = "Add .cube files or HaldCLUT images. Adding a missing LUT's file again brings it back.";
function $t({ library: e, look: t, current: n }) {
	Vt(e);
	let { Button: r, TextInput: i, List: a, ListRow: o, ListGroup: s } = J.ui, { ContextMenu: c } = J.components, l = J.develop.useParamScope(), u = J.i18n.useT(), [d, f] = q.useState(""), [p, m] = q.useState(/* @__PURE__ */ new Set()), [h, g] = q.useState(null), [_, v] = q.useState(null), [y, b] = q.useState(null), x = q.useRef(null), S = q.useRef(null);
	q.useEffect(() => (S.current?.setAttribute("webkitdirectory", ""), () => J.develop.setViewValues(null)), []);
	let C = J.catalog.useActivePhoto()?.id;
	q.useEffect(() => () => J.develop.setViewValues(null), [C]);
	let w = t.key === 0 ? 1 : t.settings.strength, T = (e) => J.develop.setViewValues(e ? Ut(e, w) : null), E = (e) => {
		T(null), l.setParams(Ve(e.key, e.sig, e.layout, e.name, {
			strength: t.key === 0 ? 1 : t.settings.strength || 1,
			inEnc: e.inEnc,
			outEnc: e.outEnc
		})), l.commit("LUT", { detail: e.name });
	}, D = async (t) => {
		let n = [...t?.files ?? []].filter((e) => kt(e.name));
		if (t && (t.value = ""), n.length !== 0) try {
			await Kt(await e.add(n.map((e) => ({
				path: e.webkitRelativePath || e.name,
				bytes: async () => new Uint8Array(await e.arrayBuffer())
			})), (e, t) => b(e < t ? {
				done: e + 1,
				total: t
			} : null)), u);
		} finally {
			b(null);
		}
	}, O = async (t, n) => {
		await J.ui.confirmDialog({
			title: n,
			message: u("Photos that use it keep their settings but are drawn without it, and say so, until you add the file again."),
			confirmLabel: u("Remove"),
			variant: "danger"
		}) && await e.remove(t.map((e) => e.id));
	}, k = (e) => void O([e], u("Remove “{name}” from the library?", { name: e.name })), A = Gt(e.entries(), d), ee = (t) => /* @__PURE__ */ q.createElement(o, {
		key: t.id,
		label: t.name,
		title: t.folder ? `${t.folder}/${t.name}` : t.name,
		current: n?.id === t.id,
		onClick: () => E(t),
		onMouseEnter: () => T(t),
		onContextMenu: (e) => {
			e.preventDefault(), T(null), v({
				x: e.clientX,
				y: e.clientY,
				entry: t
			});
		},
		onRename: (n) => void e.rename(t.id, n),
		renaming: h === t.id,
		onRenamingChange: (e) => g(e ? t.id : null),
		onRemove: () => k(t),
		removeLabel: u("Remove {name} from the library", { name: t.name })
	});
	return /* @__PURE__ */ q.createElement("div", null, /* @__PURE__ */ q.createElement("div", { className: X.toolbar }, /* @__PURE__ */ q.createElement(r, {
		variant: "secondary",
		size: "sm",
		style: Zt,
		title: u(Qt),
		disabled: y !== null,
		onClick: () => x.current?.click()
	}, u("Add files…")), /* @__PURE__ */ q.createElement(r, {
		variant: "secondary",
		size: "sm",
		style: Zt,
		title: u(Qt),
		disabled: y !== null,
		onClick: () => S.current?.click()
	}, u("Add folder…"))), y ? /* @__PURE__ */ q.createElement("p", {
		className: X.note,
		role: "status"
	}, u("Adding {done} of {total}…", y)) : null, /* @__PURE__ */ q.createElement("input", {
		ref: x,
		type: "file",
		multiple: !0,
		accept: ".cube,.png,.tif,.tiff,.jpg,.jpeg",
		style: { display: "none" },
		onChange: (e) => void D(e.currentTarget)
	}), /* @__PURE__ */ q.createElement("input", {
		ref: S,
		type: "file",
		style: { display: "none" },
		onChange: (e) => void D(e.currentTarget)
	}), e.entries().length === 0 ? /* @__PURE__ */ q.createElement("p", { className: X.empty }, u("The library is empty.")) : /* @__PURE__ */ q.createElement(q.Fragment, null, /* @__PURE__ */ q.createElement(i, {
		className: X.search,
		type: "search",
		placeholder: u("Search LUTs"),
		"aria-label": u("Search LUTs"),
		value: d,
		onChange: f
	}), A.length === 0 ? /* @__PURE__ */ q.createElement("p", { className: X.empty }, u("No LUT matches.")) : null, /* @__PURE__ */ q.createElement("div", {
		onMouseLeave: () => T(null),
		onContextMenu: (e) => {
			let t = Xt(e.currentTarget, e.target);
			t !== null && (e.preventDefault(), v({
				x: e.clientX,
				y: e.clientY,
				folder: t
			}));
		}
	}, /* @__PURE__ */ q.createElement(a, { ariaLabel: u("LUT library") }, A.map(({ folder: e, items: t }) => e === "" ? t.map(ee) : /* @__PURE__ */ q.createElement(s, {
		key: e,
		title: /* @__PURE__ */ q.createElement("span", { "data-lut-folder": e }, e),
		count: t.length,
		open: !p.has(e) || d.trim() !== "",
		onOpenChange: (t) => m((n) => {
			let r = new Set(n);
			return t ? r.delete(e) : r.add(e), r;
		})
	}, t.map(ee))))), /* @__PURE__ */ q.createElement(en, {
		count: e.entries().length,
		usage: e.usage()
	})), _ ? /* @__PURE__ */ q.createElement(c, {
		x: _.x,
		y: _.y,
		onClose: () => v(null),
		items: _.entry ? [
			{
				label: u("Rename…"),
				onClick: () => _.entry && g(_.entry.id)
			},
			"separator",
			{
				label: u("Remove from library"),
				danger: !0,
				onClick: () => _.entry && k(_.entry)
			}
		] : [{
			label: u("Remove folder from library"),
			danger: !0,
			onClick: () => {
				let t = _.folder ?? "", n = e.entries().filter((e) => e.folder === t);
				O(n, u("Remove {count} LUTs in “{folder}” from the library?", {
					count: n.length,
					folder: t
				}));
			}
		}]
	}) : null);
}
function en({ count: e, usage: t }) {
	let { ProgressBar: n, Stack: r } = J.ui, i = J.i18n.useT(), a = Math.min(100, Math.ceil(t * 100));
	return /* @__PURE__ */ q.createElement(r, { gap: 4 }, /* @__PURE__ */ q.createElement("p", {
		className: X.note,
		style: { marginTop: 6 }
	}, i("{count} LUTs, library {percent}% full", {
		count: e,
		percent: a
	})), /* @__PURE__ */ q.createElement("div", { title: i("Remove LUTs you no longer use to make room for more. A 33-point LUT takes about an eighth of the room of a 65-point one.") }, /* @__PURE__ */ q.createElement(n, { value: Math.min(1, t) })), t >= .9 ? /* @__PURE__ */ q.createElement("p", {
		className: X.warning,
		role: "status"
	}, i(t >= 1 ? "The library is full." : "The library is nearly full.")) : null);
}
function tn() {
	let { Select: e, Button: t, Stack: n, ProgressBar: r } = J.ui, i = J.catalog.useActivePhoto(), a = J.registry.use((e) => e.processingStages), o = J.i18n.useT(), [c, l] = q.useState("cube-33"), [u, d] = q.useState(null), [f, p] = q.useState(null), m = f && f.photoId === i?.id ? f.text : null, h = async () => {
		if (!i) return;
		let e = (e) => p({
			photoId: i.id,
			text: e
		});
		p(null), d(0);
		try {
			let t = await Lt(J, i, Object.values(a), je(c), d);
			Pe(t.blob, t.fileName), e(t.leftOut.length > 0 ? o("Saved {file}. A LUT can only hold colour and tone, so it leaves out: {list}.", {
				file: t.fileName,
				list: t.leftOut.join(", ")
			}) : o("Saved {file}.", { file: t.fileName }));
		} catch (t) {
			e(o("The look couldn't be exported: {reason}.", { reason: s(t instanceof Error ? t.message : String(t), o) }));
		} finally {
			d(null);
		}
	};
	return /* @__PURE__ */ q.createElement(n, { gap: 6 }, /* @__PURE__ */ q.createElement(e, {
		ariaLabel: o("LUT format"),
		value: c,
		options: R.map((e) => ({
			value: e.id,
			label: o(e.label)
		})),
		onChange: (e) => l(je(e).id)
	}), /* @__PURE__ */ q.createElement(t, {
		size: "sm",
		variant: "secondary",
		full: !0,
		title: o("Saves this photo's colour and tone as a LUT, sRGB in and out."),
		disabled: !i || u !== null,
		onClick: () => void h()
	}, o("Export look as LUT…")), u === null ? null : /* @__PURE__ */ q.createElement(r, { value: u }), m ? /* @__PURE__ */ q.createElement("p", {
		className: X.note,
		role: "status"
	}, m) : null);
}
function nn({ library: e }) {
	Vt(e);
	let { Section: t, Stack: n } = J.ui, r = J.develop.useParamScope(), i = J.i18n.useT(), a = Ge((e) => r.getParam(e)), o = Ht(a, e);
	return /* @__PURE__ */ q.createElement("div", { style: { padding: 12 } }, /* @__PURE__ */ q.createElement(n, { gap: 10 }, /* @__PURE__ */ q.createElement(Jt, {
		library: e,
		look: a,
		state: o
	}), /* @__PURE__ */ q.createElement(t, { title: i("Library") }, /* @__PURE__ */ q.createElement($t, {
		library: e,
		look: a,
		current: o.kind === "applied" ? o.entry : null
	})), /* @__PURE__ */ q.createElement(t, { title: i("Export") }, /* @__PURE__ */ q.createElement(tn, null))));
}
//#endregion
//#region src/prepare.ts
async function rn(e, t, n) {
	let r = await Pt(e, t, n);
	if (!r.ok) return r;
	let i = y(r.lut, u(r.hash));
	return {
		ok: !0,
		hash: r.hash,
		key: i.key,
		sig: i.sig,
		title: r.lut.title,
		format: r.format,
		layout: i.layout,
		texels: i.texels,
		notes: r.notes
	};
}
var an = 12, on = () => new Promise((e) => {
	let t = new MessageChannel();
	t.port1.onmessage = () => {
		t.port1.close(), e();
	}, t.port2.postMessage(null);
});
function sn(e) {
	let t = performance.now();
	return async (n, r) => (performance.now() - t > an && (await on(), t = performance.now()), rn(n, r, e));
}
function cn(e, t) {
	let n = null, r = !1, i = 0, a = /* @__PURE__ */ new Map();
	function o() {
		r = !0, n?.terminate(), n = null;
		for (let e of a.values()) t(e.name, e.bytes).then(e.resolve, e.reject);
		a.clear();
	}
	function s() {
		if (n || r) return n;
		try {
			n = e();
		} catch {
			return r = !0, null;
		}
		return n.onmessage = (e) => {
			let t = a.get(e.data.id);
			t && (a.delete(e.data.id), t.resolve(e.data.result));
		}, n.onerror = o, n;
	}
	return Object.assign((e, n) => {
		let r = s();
		if (!r) return t(e, n);
		let o = i++, c = n.slice();
		return new Promise((t, i) => {
			a.set(o, {
				name: e,
				bytes: n,
				resolve: t,
				reject: i
			}), r.postMessage({
				id: o,
				name: e,
				bytes: c
			}, [c.buffer]);
		});
	}, { dispose: o });
}
//#endregion
//#region src/prepare-worker.ts?worker&inline
var ln = "(function(){let e=[`The file can't be read.`,`The file can't be read: {reason}`,`It is already in the library as {name}.`,`Its key matches {name}'s; this file can't be told apart from it.`,`The LUT library is full. Remove LUTs you no longer use from the library, then add this file again.`,`The file isn't text, so it can't be a .cube LUT`,`The file isn't a .cube LUT or a PNG, TIFF or JPEG HaldCLUT`,`The image can't be read: {reason}`,`The table holds values that aren't numbers`,`Its entries run blue fastest; read in that order.`,`Level {level} is resampled to {size} nodes an axis.`,`Its {nodes}-node table is resampled to {size} nodes an axis.`,`no canvas to decode it on`,`The table entry on line {line} needs three numbers`,`The table entry on line {line} isn't three numbers`,`{keyword} on line {line} needs three numbers`,`{keyword} on line {line} isn't three numbers`,`{keyword} on line {line} needs two numbers`,`{keyword} on line {line} isn't two numbers`,`{keyword} on line {line} must run from a lower to a higher value`,`{keyword} on line {line} must be a whole number from 2 to {max}`,`{keyword} on line {line} comes after the table data`,`{keyword} is given twice (line {line})`,`Table data starts on line {line} before LUT_1D_SIZE or LUT_3D_SIZE`,`The table has more entries than its size calls for (line {line})`,`Line {line} isn't a keyword or a table entry: \"{text}\"`,`{keyword} (line {line}): video-range LUTs aren't supported`,`The file names no LUT_1D_SIZE or LUT_3D_SIZE`,`LUT_1D_INPUT_RANGE is given without a 1D table`,`LUT_3D_INPUT_RANGE is given without a 3D table`,`DOMAIN_MIN must be below DOMAIN_MAX in every channel`,`The table has {count} entries where its size calls for {expected}`,`The table has {count} entries where its sizes call for {expected}`,`A {width} × {height} image isn't a HaldCLUT: it must be square, {min} to {max} pixels a side, a whole number cubed`,`The image has pixels that aren't numbers`,`The image is the size of a HaldCLUT, but its pixels don't follow a HaldCLUT's colour grid`,`row {row} has an unknown filter ({filter})`,`it isn't a PNG file`,`the {chunk} chunk is cut short`,`the {chunk} chunk is damaged (checksum)`,`it uses an unknown compression or filter method`,`interlaced PNGs aren't supported; save it without interlacing`,`it has a chunk this reader doesn't know ({chunk})`,`the file is cut short`,`it has no image header`,`it has an unknown colour type ({type})`,`it is greyscale: a HaldCLUT needs colour`,`{bits}-bit samples of this colour type aren't supported`,`its palette is missing`,`its image data is damaged`,`its image data is cut short`,`a pixel names a colour the palette doesn't have`,`its LZW data is damaged`,`it isn't a TIFF file`,`it lacks a required field (tag {tag})`,`tiled TIFFs aren't supported; save it in strips`,`TIFFs with separate colour planes aren't supported`,`it isn't an RGB image`,`its channels have different bit depths`,`{bits}-bit floating-point samples aren't supported`,`{bits}-bit integer samples aren't supported`,`its predictor isn't supported`,`its strips are missing`,`a strip runs past the end of the file`,`its Deflate data is damaged`,`its compression ({compression}) isn't supported`,`a strip is cut short`,`the photo isn't open in Develop`,`the photo couldn't be rendered`];function t(e,t={}){return e.replace(/\\{(\\w+)\\}/g,(e,n)=>t[n]===void 0?e:String(t[n]))}let n=e=>e.replace(/[.*+?^${}()|[\\]\\\\]/g,`\\\\$&`);e.map(e=>{let t=[...e.matchAll(/\\{(\\w+)\\}/g)].map(e=>e[1]),r=n(e).replace(/\\\\\\{\\w+\\\\\\}/g,`([\\\\s\\\\S]*?)`);return{message:e,names:t,pattern:RegExp(`^${r}$`)}}).sort((e,t)=>e.names.length-t.names.length);function r(e){return parseInt(e.slice(0,8),16)&2147483647||1}function i(e){let t=new Uint8Array(new Float32Array(e).buffer),n=2166136261;for(let e of t)n=Math.imul(n^e,16777619);return n>>>0}function a(e){return i([e.kind,e.n3,e.n1,...e.lo3,...e.hi3,...e.lo1,...e.hi1,...e.range3,...e.range1])&2147483647}function o(e){let t=1/0,n=-1/0;for(let r of e.data)r<t&&(t=r),r>n&&(n=r);return n-t>1e-9?[t,n]:[t,t+1]}let s=(e,t)=>Math.min(65535,Math.max(0,Math.round((e-t[0])/(t[1]-t[0])*65535))),c=e=>e.kind&1?3*(e.n1-1):0,l=e=>e.kind&2?2*e.n3**3:0;function u(e,t){let n=[0,1],r={kind:+!!e.shaper|(e.cube?2:0),n3:e.cube?.size??2,n1:e.shaper?.size??2,lo3:e.cube?[...e.cube.lo]:[0,0,0],hi3:e.cube?[...e.cube.hi]:[1,1,1],lo1:e.shaper?[...e.shaper.lo]:[0,0,0],hi1:e.shaper?[...e.shaper.hi]:[1,1,1],range3:e.cube?o(e.cube):n,range1:e.shaper?o(e.shaper):n},i=new Uint8Array(4*(c(r)+l(r))),u=0;if(e.shaper){let t=r.n1,n=e.shaper.data;for(let e=0;e<3;e++)for(let a=0;a<t-1;a++){let t=s(n[3*a+e],r.range1),o=s(n[3*(a+1)+e],r.range1);i[u]=t>>8,i[u+1]=t&255,i[u+2]=o>>8,i[u+3]=o&255,u+=4}}if(e.cube){let t=e.cube.data;for(let e=0;e<t.length;e+=3){for(let n=0;n<3;n++){let a=s(t[e+n],r.range3);i[u+n]=a>>8,i[u+4+n]=a&255}u+=8}}return{key:t,layout:r,sig:a(r),texels:i}}let d=(e,t,n)=>e<t?t:e>n?n:e;function f(e){let[t,n,r]=e;return t>=n?n>=r?[0,1,2]:t>=r?[0,2,1]:[2,0,1]:r>=n?[2,1,0]:r>=t?[1,2,0]:[1,0,2]}function p(e,t,n,r=1){let i=t-1,a=[0,0,0],o=[0,0,0],s=[0,0,0];for(let e=0;e<3;e++){s[e]=d(n[e],0,1);let r=s[e]*i;a[e]=Math.min(Math.floor(r),t-2),o[e]=r-a[e]}let c=f(o),l=[a[0],a[1],a[2]],u=e=>3*(e[0]+t*(e[1]+t*e[2])),p=u(l),m=[e[p],e[p+1],e[p+2]],h=Array(9).fill(0);for(let t of c){l[t]+=1;let n=u(l);for(let r=0;r<3;r++){let a=e[n+r]-e[p+r];m[r]+=o[t]*a,h[3*t+r]=a*i}p=n}for(let e=0;e<3;e++){let t=n[e]-s[e];if(t!==0)for(let n=0;n<3;n++)m[n]+=h[3*e+n]*t}if(r!==1){for(let e=0;e<3;e++)m[e]/=r;for(let e=0;e<9;e++)h[e]/=r}return{value:m,jac:h}}function m(e,t){let n=[0,0,0];for(let r=0;r<3;r++)n[r]=(t[r]-e.lo[r])/(e.hi[r]-e.lo[r]);return p(e.data,e.size,n).value}function h(e,t,n=[0,0,0],r=[1,1,1]){let i=new Float64Array(e*e*e*3),a=(t,i)=>n[t]+(r[t]-n[t])*i/(e-1),o=0;for(let n=0;n<e;n++)for(let r=0;r<e;r++)for(let s=0;s<e;s++){let e=t(a(0,s),a(1,r),a(2,n));i[o++]=e[0],i[o++]=e[1],i[o++]=e[2]}return{size:e,lo:[...n],hi:[...r],data:i}}function g(e,t){return e.size===t?e:h(t,(t,n,r)=>m(e,[t,n,r]),e.lo,e.hi)}let _=e=>({ok:!1,error:e});function v(e,n,r){if(e.length!==3)return r===null?t(`The table entry on line {line} needs three numbers`,{line:n}):t(`{keyword} on line {line} needs three numbers`,{keyword:r,line:n});let i=e.map(Number);return i.every(Number.isFinite)?[i[0],i[1],i[2]]:r===null?t(`The table entry on line {line} isn't three numbers`,{line:n}):t(`{keyword} on line {line} isn't three numbers`,{keyword:r,line:n})}function y(e,n,r){if(e.length!==2)return t(`{keyword} on line {line} needs two numbers`,{keyword:r,line:n});let i=e.map(Number);return i.every(Number.isFinite)?i[0]<i[1]?[i[0],i[1]]:t(`{keyword} on line {line} must run from a lower to a higher value`,{keyword:r,line:n}):t(`{keyword} on line {line} isn't two numbers`,{keyword:r,line:n})}function b(e,n,r,i){let a=e.length===1?Number(e[0]):NaN;return!Number.isInteger(a)||a<2||a>i?t(`{keyword} on line {line} must be a whole number from 2 to {max}`,{keyword:r,line:n,max:i}):a}function x(e,t){let n=e.length,r=0,i=0;for(let a=0;a<n;a++)r+=e[a],i+=t[a];r/=n,i/=n;let a=0,o=0,s=0;for(let c=0;c<n;c++){let n=e[c]-r,l=t[c]-i;a+=n*l,o+=n*n,s+=l*l}return o>0&&s>0?a/Math.sqrt(o*s):0}function S(e,t){if(t<3)return!1;let n=t*t*t,r=new Float64Array(n),i=new Float64Array(n),a=new Float64Array(n),o=new Float64Array(n);for(let s=0;s<n;s++)r[s]=s%t,i[s]=Math.floor(s/(t*t)),a[s]=e[3*s],o[s]=e[3*s+2];let s=x(a,r)+x(o,i);return x(a,i)+x(o,r)>s+.5}function C(e,t){let n=new Float64Array(e.length);for(let r=0;r<t;r++)for(let i=0;i<t;i++)for(let a=0;a<t;a++){let o=3*(r+t*(i+t*a)),s=3*(a+t*(i+t*r));n[s]=e[o],n[s+1]=e[o+1],n[s+2]=e[o+2]}return n}function w(e,n){let r=null,i=null,a=null,o=null,s=null,c=null,l=null,u=/* @__PURE__ */ new Set,d=/* @__PURE__ */ new Float64Array,f=0,p=!1,m=e.replace(/^﻿/,``).split(/\\r\\n|\\r|\\n/);for(let e=0;e<m.length;e++){let n=e+1,h=m[e].trim();if(h.startsWith(`TITLE`)){if(p)return _(t(`{keyword} on line {line} comes after the table data`,{keyword:`TITLE`,line:n}));if(u.has(`TITLE`))return _(t(`{keyword} is given twice (line {line})`,{keyword:`TITLE`,line:n}));u.add(`TITLE`);let e=h.slice(5).trim(),i=/^\"([^\"]*)\"/.exec(e);r=(i?i[1]:e.split(`#`)[0]).trim();continue}let g=h.indexOf(`#`);if(g>=0&&(h=h.slice(0,g).trim()),h===``)continue;let x=h.split(/\\s+/),S=x[0];if(/^[-+.\\d]/.test(S)){if(!p){if(p=!0,i===null&&a===null)return _(t(`Table data starts on line {line} before LUT_1D_SIZE or LUT_3D_SIZE`,{line:n}));d=new Float64Array(3*((i??0)+(a??0)**3))}let e=v(x,n,null);if(typeof e==`string`)return _(e);if(f+3>d.length)return _(t(`The table has more entries than its size calls for (line {line})`,{line:n}));d[f++]=e[0],d[f++]=e[1],d[f++]=e[2];continue}if(!/^[A-Z][A-Z0-9_]*$/.test(S))return _(t(`Line {line} isn't a keyword or a table entry: \"{text}\"`,{line:n,text:h.slice(0,40)}));if(p)return _(t(`{keyword} on line {line} comes after the table data`,{keyword:S,line:n}));if(u.has(S))return _(t(`{keyword} is given twice (line {line})`,{keyword:S,line:n}));u.add(S);let C=x.slice(1);switch(S){case`LUT_1D_SIZE`:{let e=b(C,n,S,65536);if(typeof e==`string`)return _(e);i=e;break}case`LUT_3D_SIZE`:{let e=b(C,n,S,256);if(typeof e==`string`)return _(e);a=e;break}case`DOMAIN_MIN`:case`DOMAIN_MAX`:{let e=v(C,n,S);if(typeof e==`string`)return _(e);S===`DOMAIN_MIN`?o=e:s=e;break}case`LUT_1D_INPUT_RANGE`:case`LUT_3D_INPUT_RANGE`:{let e=y(C,n,S);if(typeof e==`string`)return _(e);S===`LUT_1D_INPUT_RANGE`?c=e:l=e;break}case`LUT_IN_VIDEO_RANGE`:case`LUT_OUT_VIDEO_RANGE`:return _(t(`{keyword} (line {line}): video-range LUTs aren't supported`,{keyword:S,line:n}))}}if(i===null&&a===null)return _(t(`The file names no LUT_1D_SIZE or LUT_3D_SIZE`));if(c&&i===null)return _(t(`LUT_1D_INPUT_RANGE is given without a 1D table`));if(l&&a===null)return _(t(`LUT_3D_INPUT_RANGE is given without a 3D table`));let h=o??[0,0,0],g=s??[1,1,1];for(let e=0;e<3;e++)if(!(h[e]<g[e]))return _(t(`DOMAIN_MIN must be below DOMAIN_MAX in every channel`));let x=(i??0)+(a??0)**3,w=f/3;if(w!==x)return _(t(i&&a?`The table has {count} entries where its sizes call for {expected}`:`The table has {count} entries where its size calls for {expected}`,{count:w,expected:x}));let T=(e,t,n,r)=>({size:e,lo:r?[r[0],r[0],r[0]]:[...h],hi:r?[r[1],r[1],r[1]]:[...g],data:d.slice(3*t,3*(t+n))}),E=i===null?null:T(i,0,i,c),D=a===null?null:T(a,i??0,a**3,l),O=`red-fastest`;return D&&S(D.data,D.size)&&(D={...D,data:C(D.data,D.size)},O=`blue-fastest`),{ok:!0,lut:{title:r||n,shaper:E,cube:D},axisOrder:O}}function T(e,t){if(e!==t)return null;for(let t=2;t<=16;t++)if(t**3===e)return t;return null}function E(e,t){let n=e.width*e.height,r=(e,n)=>Math.floor(e/t**n)%t,i=0;for(let t=0;t<3;t++)for(let a=0;a<3;a++){let o=0,s=0,c=0,l=0,u=0;for(let i=0;i<n;i++){let n=r(i,t),d=e.data[3*i+a];o+=n,s+=d,c+=n*n,l+=d*d,u+=n*d}let d=c-o*o/n,f=l-s*s/n;d>0&&f>0&&(i=Math.max(i,Math.abs((u-o*s/n)/Math.sqrt(d*f))))}return i}function D(e,n){let r=T(e.width,e.height);if(r===null)return{ok:!1,error:t(`A {width} × {height} image isn't a HaldCLUT: it must be square, {min} to {max} pixels a side, a whole number cubed`,{width:e.width,height:e.height,min:8,max:4096})};let i=r*r;for(let n=0;n<e.data.length;n++)if(!Number.isFinite(e.data[n]))return{ok:!1,error:t(`The image has pixels that aren't numbers`)};if(E(e,i)<.3)return{ok:!1,error:t(`The image is the size of a HaldCLUT, but its pixels don't follow a HaldCLUT's colour grid`)};let a;if(i<=65){let t=new Float64Array(e.data.length);for(let n=0;n<t.length;n++)t[n]=e.data[n]/e.scale;a={size:i,lo:[0,0,0],hi:[1,1,1],data:t}}else a=h(65,(t,n,r)=>p(e.data,i,[t,n,r],e.scale).value);return{ok:!0,lut:{title:n,shaper:null,cube:a},level:r}}async function O(e,t){let n=t.writable.getWriter(),r=n.write(e).then(()=>n.close()),i=t.readable.getReader(),a=[],o=0;for(;;){let{done:e,value:t}=await i.read();if(e)break;a.push(t),o+=t.length}await r;let s=new Uint8Array(o),c=0;for(let e of a)s.set(e,c),c+=e.length;return s}let k=e=>O(e,new DecompressionStream(`deflate`)),A=null;function j(e,t=0,n=e.length){if(!A){A=/* @__PURE__ */ new Uint32Array(256);for(let e=0;e<256;e++){let t=e;for(let e=0;e<8;e++)t=t&1?3988292384^t>>>1:t>>>1;A[e]=t>>>0}}let r=4294967295;for(let i=t;i<n;i++)r=A[(r^e[i])&255]^r>>>8;return(r^4294967295)>>>0}let M=[137,80,78,71,13,10,26,10],N={0:1,2:3,3:1,4:2,6:4},P=(e,t)=>(e[t]<<24|e[t+1]<<16|e[t+2]<<8|e[t+3])>>>0;function F(e,t,n){let r=e+t-n,i=Math.abs(r-e),a=Math.abs(r-t),o=Math.abs(r-n);return i<=a&&i<=o?e:a<=o?t:n}function I(e,n,r,i){let a=new Uint8Array(n*r);for(let o=0;o<n;o++){let n=e[o*(r+1)],s=o*(r+1)+1,c=o*r,l=c-r;for(let u=0;u<r;u++){let r=e[s+u],d=u>=i?a[c+u-i]:0,f=o>0?a[l+u]:0,p=u>=i&&o>0?a[l+u-i]:0;switch(n){case 0:a[c+u]=r;break;case 1:a[c+u]=r+d;break;case 2:a[c+u]=r+f;break;case 3:a[c+u]=r+(d+f>>1);break;case 4:a[c+u]=r+F(d,f,p);break;default:throw Error(t(`row {row} has an unknown filter ({filter})`,{row:o+1,filter:n}))}}}return a}function L(e){return M.every((t,n)=>e[n]===t)}async function R(e){if(!L(e))throw Error(t(`it isn't a PNG file`));let n=8,r=0,i=0,a=0,o=-1,s=null,c=[],l=!1;for(;n+12<=e.length;){let u=P(e,n),d=String.fromCharCode(e[n+4],e[n+5],e[n+6],e[n+7]),f=n+8,p=f+u;if(p+4>e.length)throw Error(t(`the {chunk} chunk is cut short`,{chunk:d}));if(j(e,n+4,p)!==P(e,p))throw Error(t(`the {chunk} chunk is damaged (checksum)`,{chunk:d}));let m=e.subarray(f,p);if(d===`IHDR`){if(r=P(m,0),i=P(m,4),a=m[8],o=m[9],m[10]!==0||m[11]!==0)throw Error(t(`it uses an unknown compression or filter method`));if(m[12]!==0)throw Error(t(`interlaced PNGs aren't supported; save it without interlacing`))}else if(d===`PLTE`)s=m.slice();else if(d===`IDAT`)c.push(m);else if(d===`IEND`){l=!0;break}else if(d.charCodeAt(0)<97)throw Error(t(`it has a chunk this reader doesn't know ({chunk})`,{chunk:d}));n=p+4}if(!l)throw Error(t(`the file is cut short`));if(r===0||i===0)throw Error(t(`it has no image header`));let u=N[o];if(u===void 0)throw Error(t(`it has an unknown colour type ({type})`,{type:o}));if(o===0||o===4)throw Error(t(`it is greyscale: a HaldCLUT needs colour`));if(o===3?a!==8:a!==8&&a!==16)throw Error(t(`{bits}-bit samples of this colour type aren't supported`,{bits:a}));if(o===3&&!s)throw Error(t(`its palette is missing`));let d=c.reduce((e,t)=>e+t.length,0),f=new Uint8Array(d),p=0;for(let e of c)f.set(e,p),p+=e.length;let m;try{m=await k(f)}catch{throw Error(t(`its image data is damaged`))}let h=a/8*u,g=r*h;if(m.length<i*(g+1))throw Error(t(`its image data is cut short`));let _=I(m,i,g,h),v=r*i;if(a===16){let e=new Uint16Array(v*3);for(let t=0;t<v;t++){let n=t*h;for(let r=0;r<3;r++)e[3*t+r]=_[n+2*r]<<8|_[n+2*r+1]}return{width:r,height:i,data:e,scale:65535}}let y=new Uint8Array(v*3);for(let e=0;e<v;e++)if(s){let n=_[e]*3;if(n+3>s.length)throw Error(t(`a pixel names a colour the palette doesn't have`));y.set(s.subarray(n,n+3),3*e)}else{let t=e*h;y[3*e]=_[t],y[3*e+1]=_[t+1],y[3*e+2]=_[t+2]}return{width:r,height:i,data:y,scale:255}}let z={width:256,height:257,bits:258,compression:259,photometric:262,stripOffsets:273,samples:277,rowsPerStrip:278,stripBytes:279,planar:284,predictor:317,tileWidth:322,sampleFormat:339},B={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8};function V(e){return e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42}function H(e,n){let r=/* @__PURE__ */ new Int32Array(4096),i=/* @__PURE__ */ new Uint8Array(4096),a=/* @__PURE__ */ new Uint16Array(4096),o=/* @__PURE__ */ new Uint8Array(4096);for(let e=0;e<256;e++)r[e]=-1,i[e]=e,a[e]=1,o[e]=e;let s=new Uint8Array(Math.max(n,1)),c=0,l=0,u=9,d=258,f=-1,p=e.length*8,m=()=>{if(l+u>p)return 257;let t=0;for(let n=0;n<u;n++){let r=l+n;t=t<<1|e[r>>3]>>7-(r&7)&1}return l+=u,t},h=e=>{let t=a[e];if(c+t>s.length){let e=new Uint8Array(Math.max(s.length*2,c+t));e.set(s),s=e}let n=e;for(let e=t-1;e>=0;e--)s[c+e]=i[n],n=r[n];c+=t},g=(e,t)=>{d>=4096||(r[d]=e,i[d]=t,a[d]=a[e]+1,o[d]=o[e],d++,d===(1<<u)-1&&u<12&&u++)};for(;;){let e=m();if(e===257)break;if(e===256)d=258,u=9,f=-1;else{if(f===-1){if(e>255)throw Error(t(`its LZW data is damaged`));h(e)}else if(e<d)h(e),g(f,o[e]);else if(e===d)g(f,o[f]),h(e);else throw Error(t(`its LZW data is damaged`));f=e}}return s.subarray(0,c)}function U(e,t){let n=new Uint8Array(t),r=0,i=0;for(;i<e.length&&r<t;){let a=e[i++]<<24>>24;if(a>=0)for(let o=0;o<=a&&r<t;o++)n[r++]=e[i++];else if(a!==-128){let o=e[i++];for(let e=0;e<1-a&&r<t;e++)n[r++]=o}}return n}async function W(e){if(!V(e))throw Error(t(`it isn't a TIFF file`));let n=new DataView(e.buffer,e.byteOffset,e.byteLength),r=e[0]===73,i=e=>n.getUint16(e,r),a=e=>n.getUint32(e,r),o=a(4);if(o+2>e.length)throw Error(t(`the file is cut short`));let s=i(o),c=/* @__PURE__ */ new Map;for(let n=0;n<s;n++){let r=o+2+12*n;if(r+12>e.length)throw Error(t(`the file is cut short`));let s=i(r),l=i(r+2),u=a(r+4),d=B[l]??0;if(l!==3&&l!==4)continue;let f=d*u<=4?r+8:a(r+8);if(f+d*u>e.length)throw Error(t(`the file is cut short`));let p=[];for(let e=0;e<u;e++)p.push(l===3?i(f+2*e):a(f+4*e));c.set(s,p)}let l=(e,n)=>{let r=c.get(e)?.[0]??n;if(r===void 0)throw Error(t(`it lacks a required field (tag {tag})`,{tag:e}));return r},u=l(z.width),d=l(z.height),f=l(z.samples,1),p=c.get(z.bits)??[1],m=p[0],h=l(z.compression,1),g=l(z.predictor,1),_=l(z.sampleFormat,1);if(c.has(z.tileWidth))throw Error(t(`tiled TIFFs aren't supported; save it in strips`));if(l(z.planar,1)!==1)throw Error(t(`TIFFs with separate colour planes aren't supported`));if(l(z.photometric,2)!==2||f<3)throw Error(t(`it isn't an RGB image`));if(p.some(e=>e!==m))throw Error(t(`its channels have different bit depths`));let v=_===3&&m===32?`float`:_===1&&(m===8||m===16)?`uint`:null;if(!v)throw Error(t(_===3?`{bits}-bit floating-point samples aren't supported`:`{bits}-bit integer samples aren't supported`,{bits:m}));if(g!==1&&(g!==2||v!==`uint`))throw Error(t(`its predictor isn't supported`));let y=c.get(z.stripOffsets),b=c.get(z.stripBytes);if(!y||!b||y.length!==b.length)throw Error(t(`its strips are missing`));let x=Math.min(l(z.rowsPerStrip,d),d),S=m/8,C=u*f*S,w=new Uint8Array(C*d);for(let n=0;n<y.length;n++){let r=Math.min(x,d-n*x);if(r<=0)break;let i=r*C;if(y[n]+b[n]>e.length)throw Error(t(`a strip runs past the end of the file`));let a=e.subarray(y[n],y[n]+b[n]),o;if(h===1)o=a;else if(h===5)o=H(a,i);else if(h===8||h===32946)try{o=await k(a)}catch{throw Error(t(`its Deflate data is damaged`))}else if(h===32773)o=U(a,i);else throw Error(t(`its compression ({compression}) isn't supported`,{compression:h}));if(o.length<i)throw Error(t(`a strip is cut short`));w.set(o.subarray(0,i),n*x*C)}let T=u*d,E=new DataView(w.buffer);if(v===`float`){let e=new Float32Array(T*3);for(let t=0;t<T;t++)for(let n=0;n<3;n++)e[3*t+n]=E.getFloat32((t*f+n)*4,r);return{width:u,height:d,data:e,scale:1}}let D=m===16?new Uint16Array(T*f):w;if(m===16)for(let e=0;e<D.length;e++)D[e]=E.getUint16(2*e,r);if(g===2){let e=m===16?65535:255;for(let t=0;t<d;t++)for(let n=1;n<u;n++)for(let r=0;r<f;r++){let i=(t*u+n)*f+r;D[i]=D[i]+D[i-f]&e}}let O=m===16?new Uint16Array(T*3):new Uint8Array(T*3);for(let e=0;e<T;e++)for(let t=0;t<3;t++)O[3*e+t]=D[e*f+t];return{width:u,height:d,data:O,scale:m===16?65535:255}}let G=e=>e[0]===255&&e[1]===216&&e[2]===255;function K(e){let t=e.split(/[\\\\/]/).pop()??e,n=t.lastIndexOf(`.`);return n>0?t.slice(0,n):t}async function q(e){let t=await crypto.subtle.digest(`SHA-256`,e);return[...new Uint8Array(t)].map(e=>e.toString(16).padStart(2,`0`)).join(``)}function J(e){return e===null||e.data.every(Number.isFinite)}async function Y(e,n,r){let i=K(e),a=[],o,s;if(e.toLowerCase().endsWith(`.cube`)){let e;try{e=new TextDecoder(`utf-8`,{fatal:!0}).decode(n)}catch{return{ok:!1,error:t(`The file isn't text, so it can't be a .cube LUT`)}}let r=w(e,i);if(!r.ok)return r;o=r.lut,s=`cube`,r.axisOrder===`blue-fastest`&&a.push(t(`Its entries run blue fastest; read in that order.`))}else{let e;try{if(L(n))e=await R(n);else if(V(n))e=await W(n);else if(G(n))e=await r(n);else return{ok:!1,error:t(`The file isn't a .cube LUT or a PNG, TIFF or JPEG HaldCLUT`)}}catch(e){return{ok:!1,error:t(`The image can't be read: {reason}`,{reason:e instanceof Error?e.message:String(e)})}}let c=D(e,i);if(!c.ok)return c;o=c.lut,s=`hald`,c.level*c.level>65&&a.push(t(`Level {level} is resampled to {size} nodes an axis.`,{level:c.level,size:65}))}return!J(o.shaper)||!J(o.cube)?{ok:!1,error:t(`The table holds values that aren't numbers`)}:(o.cube&&o.cube.size>65&&(a.push(t(`Its {nodes}-node table is resampled to {size} nodes an axis.`,{nodes:o.cube.size,size:65})),o={...o,cube:g(o.cube,65)}),{ok:!0,lut:o,format:s,hash:await q(n),notes:a})}let X=async e=>{let n=await createImageBitmap(new Blob([e],{type:`image/jpeg`}),{colorSpaceConversion:`none`,premultiplyAlpha:`none`}),r=new OffscreenCanvas(n.width,n.height),i=r.getContext(`2d`);if(!i)throw Error(t(`no canvas to decode it on`));i.drawImage(n,0,0);let a=i.getImageData(0,0,n.width,n.height).data,o=new Uint8Array(n.width*n.height*3);for(let e=0;e<o.length/3;e++)o[3*e]=a[4*e],o[3*e+1]=a[4*e+1],o[3*e+2]=a[4*e+2];return n.close(),{width:r.width,height:r.height,data:o,scale:255}};async function Z(e,t,n){let i=await Y(e,t,n);if(!i.ok)return i;let a=u(i.lut,r(i.hash));return{ok:!0,hash:i.hash,key:a.key,sig:a.sig,title:i.lut.title,format:i.format,layout:a.layout,texels:a.texels,notes:i.notes}}self.addEventListener(`message`,e=>{let{id:n,name:r,bytes:i}=e.data;Z(r,i,X).catch(e=>({ok:!1,error:t(`The file can't be read: {reason}`,{reason:e instanceof Error?e.message:String(e)})})).then(e=>{let t={id:n,result:e};self.postMessage(t,{transfer:e.ok?[e.texels.buffer]:[]})})})})();\n//# sourceMappingURL=prepare-worker-DzwZ34NZ.js.map", un = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", ln], { type: "text/javascript;charset=utf-8" });
function dn(e) {
	let t;
	try {
		if (t = un && (self.URL || self.webkitURL).createObjectURL(un), !t) throw "";
		let n = new Worker(t, { name: e?.name });
		return n.addEventListener("error", () => {
			(self.URL || self.webkitURL).revokeObjectURL(t);
		}), n;
	} catch {
		return new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(ln), { name: e?.name });
	}
}
//#endregion
//#region src/store.ts
var fn = "lut-tools", Z = "luts";
function pn(e) {
	return new Promise((t, n) => {
		e.onsuccess = () => t(e.result), e.onerror = () => n(e.error ?? /* @__PURE__ */ Error("IndexedDB request failed"));
	});
}
function mn(e) {
	return new Promise((t, n) => {
		e.oncomplete = () => t(), e.onerror = () => n(e.error ?? /* @__PURE__ */ Error("IndexedDB transaction failed")), e.onabort = () => n(e.error ?? /* @__PURE__ */ Error("IndexedDB transaction aborted"));
	});
}
function hn() {
	let e = null, t = () => (e ??= new Promise((e, t) => {
		let n = indexedDB.open(fn, 1);
		n.onupgradeneeded = () => {
			n.result.objectStoreNames.contains(Z) || n.result.createObjectStore(Z, { keyPath: "id" });
		}, n.onsuccess = () => e(n.result), n.onerror = () => t(n.error ?? /* @__PURE__ */ Error("the LUT library can't be opened"));
	}), e);
	return {
		async all() {
			return pn((await t()).transaction(Z, "readonly").objectStore(Z).getAll());
		},
		async put(e) {
			let n = (await t()).transaction(Z, "readwrite");
			n.objectStore(Z).put(e), await mn(n);
		},
		async delete(e) {
			let n = (await t()).transaction(Z, "readwrite");
			n.objectStore(Z).delete(e), await mn(n);
		}
	};
}
function gn(e = []) {
	let t = new Map(e.map((e) => [e.id, e]));
	return {
		all: async () => [...t.values()],
		put: async (e) => void t.set(e.id, e),
		delete: async (e) => void t.delete(e)
	};
}
//#endregion
//#region src/index.tsx
var _n = `${z}.panel`, vn = `${z}.styles`, Q = null, $ = null, yn = () => Q;
function bn() {
	let e = J.stores.useDevelopStore.getState();
	e.setDynParams(He()), e.commitEdit("LUT reset", { detail: "All settings" });
}
function xn(e) {
	Rt(e), Q?.dispose(), $?.(), e.registerProcessingStage(Ze()), e.registerProcessingStage(et()), e.registerStylesheet({
		id: vn,
		css: Bt(e.ui.tokens)
	});
	let t = cn(() => new dn({ name: "LUT import" }), sn(Ft));
	$ = t.dispose;
	let n = A({
		store: typeof indexedDB > "u" ? gn() : hn(),
		setPage: (t, n) => e.setStageTexture(B, W, n, f(t)),
		prepare: t,
		channel: ee(`${z}.library`)
	});
	Q = n, n.reload().catch((e) => console.error("[lut-tools] the LUT library couldn't be read:", e)), e.registerPanel({
		id: _n,
		title: "LUT",
		component: () => /* @__PURE__ */ q.createElement(nn, { library: n }),
		defaultDock: {
			module: "develop",
			direction: "right"
		},
		modules: ["develop"],
		onReset: bn
	});
}
function Sn() {
	Q && (Q.dispose(), Q = null, $?.(), $ = null, J.develop.setViewValues(null), J.unregisterProcessingStage(B), J.unregisterProcessingStage(V));
}
//#endregion
export { _n as PANEL_ID, vn as STYLESHEET_ID, xn as activate, yn as activeLibrary, Sn as deactivate };

//# sourceMappingURL=index.js.map