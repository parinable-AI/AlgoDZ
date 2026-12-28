// ================= تحويل الخوارزمية إلى مخطط انسيابي =================
(function () {
"use strict";

// ---------- كتابة التعابير ----------
const PREC = { ou: 1, et: 2, not: 3, "=": 4, "<>": 4, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, div: 6, mod: 6, neg: 7, "^": 8 };
// رموز العرض بالفرنسية، ورموز التنفيذ في Flowchart DZ
const SHOW = { ou: "OU", et: "ET", "<>": "≠", "<=": "≤", ">=": "≥", not: "NON", fn: { sqrt: "Sqrt", abs: "abs", ent: "ent" } };
const RUN = { ou: "OR", et: "AND", "=": "==", "<>": "!=", mod: "%", not: "NOT", fn: { sqrt: "sqrt", abs: "abs", ent: "floor" } };

function print(e, style, min = 0) {
    let text, prec = 9;
    if (e.kind === "lit") {
        if (e.type === "B") text = style === RUN ? String(e.value) : e.value ? "Vrai" : "Faux";
        else if (e.type === "S" || e.type === "C") text = e.value.includes('"') ? `'${e.value}'` : `"${e.value}"`;
        else text = String(e.value);
    } else if (e.kind === "var") text = e.name;
    else if (e.kind === "call") text = `${style.fn[e.fn]}(${print(e.a, style)})`;
    else if (e.kind === "neg") { prec = PREC.neg; const a = print(e.a, style, prec); text = a.startsWith("-") ? `-(${a})` : `-${a}`; }
    else if (e.kind === "not") { prec = PREC.not; text = `${style.not} (${print(e.a, style)})`; }
    else if (style === RUN && (e.op === "^" || e.op === "div")) {
        const a = print(e.a, style), b = print(e.b, style);
        text = e.op === "^" ? `pow(${a}, ${b})` : `floor((${a}) / (${b}))`;
    } else {
        prec = PREC[e.op];
        const right = e.op === "^";
        text = `${print(e.a, style, prec + (right ? 1 : 0))} ${style[e.op] || e.op} ${print(e.b, style, prec + (right ? 0 : 1))}`;
    }
    return prec < min ? `(${text})` : text;
}

// ---------- بناء المخطط وتحديد مواضعه ----------
// forExport: ملف Flowchart DZ (حلقة POUR فيه تقبل أعداداً ثابتة فقط)
function build(program, forExport) {
    const style = forExport ? RUN : SHOW;
    const nodes = [], links = [], edges = [], labels = [];
    const name = key => program.symbols.get(key).name;
    const measureText = t => Math.max(150, t.length * 8.6 + 44);
    const simple = (type, text, extra = {}) => ({ kind: "node", type, text, ...extra });

    // تحويل الشجرة إلى أشكال
    function shapes(list) {
        const out = [];
        for (const s of list) {
            if (s.kind === "assign") out.push(simple("process", `${name(s.key)} ${forExport ? "=" : "←"} ${print(s.value, style)}`));
            else if (s.kind === "read") {
                const content = s.targets.map(name).join(", ");
                out.push(simple("input", `Lire(${content})`, { ioType: "input", content }));
            } else if (s.kind === "write") {
                const content = s.items.map(e => print(e, style)).join(", ");
                out.push(simple("input", `Écrire(${content})`, { ioType: "output", content }));
            } else if (s.kind === "if") {
                const nest = i => ({
                    kind: "if", cond: print(s.branches[i].cond, style), yes: shapes(s.branches[i].body),
                    no: i + 1 < s.branches.length ? [nest(i + 1)] : shapes(s.otherwise)
                });
                out.push(nest(0));
            } else if (s.kind === "while") out.push({ kind: "while", cond: print(s.cond, style), body: shapes(s.body) });
            else if (s.kind === "repeat") out.push({ kind: "repeat", cond: print(s.cond, style), body: shapes(s.body) });
            else if (s.kind === "for") {
                const v = name(s.key);
                const literal = e => !e ? 1 : e.kind === "lit" ? e.value : e.kind === "neg" && e.a.kind === "lit" ? -e.a.value : null;
                const start = literal(s.from), end = literal(s.to), step = literal(s.step);
                if (!forExport || [start, end, step].every(x => x !== null)) {
                    const text = `Pour ${v} de ${print(s.from, style)} à ${print(s.to, style)}${s.step ? ` (pas = ${print(s.step, style)})` : ""}`;
                    out.push({ kind: "for", text, variable: v, startValue: start, endValue: end, stepValue: step, body: shapes(s.body) });
                } else {
                    // حدود متغيرة: نعبّر عن الحلقة بشرط وعدّاد
                    const stepText = s.step ? print(s.step, style) : "1";
                    out.push(simple("process", `${v} = ${print(s.from, style)}`));
                    out.push({ kind: "while", cond: `${v} ${step !== null && step < 0 ? ">=" : "<="} ${print(s.to, style)}`,
                        body: [...shapes(s.body), simple("process", `${v} = ${v} + ${stepText}`)] });
                }
            }
        }
        return out;
    }

    const GAP = 44, H = 56, DH = 80;
    const diamondWidth = t => Math.max(130, t.length * 10 + 60);

    // حساب المساحة التي تحتاجها كل كتلة (يسار، يمين، ارتفاع)
    function measure(list) {
        let l = 75, r = 75, h = 0;
        for (const s of list) {
            measureOne(s);
            l = Math.max(l, s.l); r = Math.max(r, s.r); h += s.h;
        }
        return { l, r, h };
    }
    function measureOne(s) {
        if (s.kind === "node") { s.w = measureText(s.text); s.l = s.r = s.w / 2; s.h = H + GAP; return; }
        if (s.kind === "if") {
            s.w = diamondWidth(s.cond);
            const a = measure(s.yes), b = measure(s.no);
            s.offL = Math.max(a.r + 24, s.w / 2 + 40);
            s.offR = Math.max(b.l + 24, s.w / 2 + 40);
            s.l = s.offL + a.l; s.r = s.offR + b.r;
            s.h = DH + GAP + Math.max(a.h, b.h) + 16;
            return;
        }
        const body = measure(s.body);
        if (s.kind === "repeat") {
            s.w = diamondWidth(s.cond);
            s.l = Math.max(body.l, s.w / 2) + 40; s.r = Math.max(body.r, s.w / 2);
            s.h = body.h + DH + GAP + 20;
            return;
        }
        s.w = s.kind === "while" ? diamondWidth(s.cond) : measureText(s.text);
        s.off = Math.max(body.r + 30, s.w / 2 + 30);
        s.l = s.off + body.l + 30; s.r = s.w / 2 + 40;
        s.h = DH + GAP + body.h + 56;
    }

    // نهاية مفتوحة: من أي شكل خرجت، وبأي فرع، والنقاط المرسومة حتى الآن
    const end = (from, branch, points, label) => ({ from, branch, points, label });
    let nextId = 1;

    function place(type, text, cx, y, w, h, incoming, extra = {}) {
        const node = { id: nextId++, type, text, cx, y, w, h, ...extra };
        nodes.push(node);
        connect(incoming, node.id, cx, y);
        return node;
    }
    function connect(ends, to, cx, y) {
        ends.forEach(e => {
            links.push({ id: links.length + 1, from: e.from, to, branch: e.branch });
            const [x, last] = e.points[e.points.length - 1];
            edges.push({ points: [...e.points, ...(x === cx ? [] : [[x, Math.max(last, y - 20)], [cx, Math.max(last, y - 20)]]), [cx, y]], arrow: true });
        });
    }
    const label = (x, y, text) => labels.push({ x, y, text });

    function layout(list, cx, y, incoming) {
        for (const s of list) {
            if (s.kind === "node") {
                const n = place(s.type, s.text, cx, y, s.w, H, incoming, { ioType: s.ioType, content: s.content });
                incoming = [end(n.id, "", [[cx, y + H]])];
            } else if (s.kind === "if") {
                const d = place("decision", s.cond, cx, y, s.w, DH, incoming);
                const mid = y + DH / 2, top = y + DH + GAP - 16;
                label(cx - s.w / 2 - 16, mid - 7, "نعم");
                label(cx + s.w / 2 + 16, mid - 7, "لا");
                const a = layout(s.yes, cx - s.offL, top, [end(d.id, "نعم", [[cx - s.w / 2, mid], [cx - s.offL, mid]])]);
                const b = layout(s.no, cx + s.offR, top, [end(d.id, "لا", [[cx + s.w / 2, mid], [cx + s.offR, mid]])]);
                incoming = [...a, ...b];
            } else if (s.kind === "repeat") {
                const firstNode = nodes.length;
                const inner = layout(s.body, cx, y, incoming);
                const bodyHeight = s.body.reduce((t, x) => t + x.h, 0);
                const dy = y + bodyHeight, mid = dy + DH / 2;
                const d = place("decision", s.cond, cx, dy, s.w, DH, inner);
                const entry = (nodes[firstNode] || d).id;
                const lx = cx - s.l + 16;
                links.push({ id: links.length + 1, from: d.id, to: entry, branch: "لا" });
                edges.push({ points: [[cx - s.w / 2, mid], [lx, mid], [lx, y - 14], [cx, y - 14]], arrow: true });
                label(cx - s.w / 2 - 14, mid - 7, "لا");
                label(cx + 16, dy + DH + 14, "نعم");
                incoming = [end(d.id, "نعم", [[cx, dy + DH]])];
            } else {
                const isFor = s.kind === "for";
                const head = place(isFor ? "for" : "decision", isFor ? s.text : s.cond, cx, y, s.w, DH, incoming,
                    isFor ? { variable: s.variable, startValue: s.startValue, endValue: s.endValue, stepValue: s.stepValue } : {});
                const mid = y + DH / 2, bx = cx - s.off;
                const enter = isFor ? "جسم التكرار" : "نعم", leave = isFor ? "خروج" : "لا";
                label(cx - s.w / 2 - 16, mid - 7, isFor ? "كرّر" : "نعم");
                label(cx + s.w / 2 + 18, mid - 7, isFor ? "خروج" : "لا");
                const before = nodes.length;
                const open = [end(head.id, enter, [[cx - s.w / 2, mid], [bx, mid]])];
                const back = layout(s.body, bx, y + DH + GAP - 16, open);
                const bottom = y + s.h - 56;
                const lx = cx - s.l + 8;
                back.forEach(e => {
                    links.push({ id: links.length + 1, from: e.from, to: head.id, branch: e.branch });
                    const [x, last] = e.points[e.points.length - 1];
                    edges.push({ points: [...e.points, [x, Math.max(last, bottom)], [lx, Math.max(last, bottom)], [lx, y - 14], [cx, y - 14]], arrow: false });
                });
                edges.push({ points: [[cx, y - 14], [cx, y]], arrow: true });
                const rx = cx + s.w / 2 + 34;
                incoming = [end(head.id, leave, [[cx + s.w / 2, mid], [rx, mid], [rx, bottom + 18]])];
            }
            y += s.h;
        }
        return incoming;
    }

    // الثوابت تُكتب كعمليات في أول مخطط Flowchart DZ
    const constants = program.constants.map(c => simple("process",
        `${name(c.key)} = ${print(c.value, style)}`));
    const main = [...constants, ...shapes(program.body)];
    const size = measure(main);
    const cx = size.l + 30;
    const startNode = place("start", forExport ? "بداية" : "Début", cx, 30, 150, H, []);
    const open = layout(main, cx, 30 + H + GAP, [end(startNode.id, "", [[cx, 30 + H]])]);
    const endY = 30 + H + GAP + size.h + 10;
    place("start", forExport ? "نهاية" : "Fin", cx, endY, 150, H, open);
    return { nodes, links, edges, labels, width: size.l + size.r + 60, height: endY + H + 30 };
}

// ---------- ملف Flowchart DZ ----------
function toProject(program) {
    const chart = build(program, true);
    const sizes = { decision: [120, 90], for: [160, 85] };
    const nodes = chart.nodes.map(n => {
        const [w, h] = sizes[n.type] || [150, 62];
        const node = { id: n.id, type: n.type, text: n.text, x: Math.round(n.cx - w / 2), y: Math.round(n.y * 1.15) };
        if (n.type === "input") {
            node.ioType = n.ioType;
            node.content = n.content;
            node.text = `${n.ioType === "output" ? "أكتب" : "إقرأ"} ${n.content}`;
        }
        if (n.type === "for") {
            Object.assign(node, { variable: n.variable, startValue: n.startValue, endValue: n.endValue, stepValue: n.stepValue });
            node.text = `POUR ${n.variable}\n${n.startValue} → ${n.endValue}\nPAS ${n.stepValue}`;
        }
        return node;
    });
    return { version: 3, name: program.title, nodes, links: chart.links };
}

// ---------- الرسم ----------
const STYLE = {
    start: ["#0f9d6a", "#e0f8ee"], process: ["#2456e6", "#e8efff"], input: ["#e8710a", "#fff0df"],
    decision: ["#7a47dd", "#f1eaff"], for: ["#0b8ca6", "#ddf4f8"]
};
const xml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function shape(n) {
    const [stroke, fill] = STYLE[n.type];
    const x = n.cx - n.w / 2, y = n.y, w = n.w, h = n.h;
    const paint = `fill="${fill}" stroke="${stroke}" stroke-width="2"`;
    let body;
    if (n.type === "decision") body = `<polygon points="${n.cx},${y} ${x + w},${y + h / 2} ${n.cx},${y + h} ${x},${y + h / 2}" ${paint}/>`;
    else if (n.type === "input") body = `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" ${paint}/>`;
    else if (n.type === "for") {
        const c = 22;
        body = `<polygon points="${x + c},${y + 8} ${x + w - c},${y + 8} ${x + w},${y + h / 2} ${x + w - c},${y + h - 8} ${x + c},${y + h - 8} ${x},${y + h / 2}" ${paint}/>`;
    } else body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${n.type === "start" ? h / 2 : 7}" ${paint}/>`;
    return body + `<text x="${n.cx}" y="${y + h / 2 + 5}" text-anchor="middle" direction="ltr" font-size="14" font-weight="700" fill="#17213c">${xml(n.text)}</text>`;
}

function toSVG(program) {
    const c = build(program, false);
    const lines = c.edges.map(e => `<polyline points="${e.points.map(p => p.join(",")).join(" ")}" fill="none" stroke="#3b4a6b" stroke-width="2"${e.arrow ? ' marker-end="url(#tip)"' : ""}/>`).join("");
    const labels = c.labels.map(l => `<text x="${l.x}" y="${l.y}" text-anchor="middle" font-size="13" font-weight="700" fill="#7a47dd" stroke="#fff" stroke-width="4" paint-order="stroke">${l.text}</text>`).join("");
    return {
        width: Math.ceil(c.width), height: Math.ceil(c.height),
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(c.width)}" height="${Math.ceil(c.height)}" viewBox="0 0 ${Math.ceil(c.width)} ${Math.ceil(c.height)}" font-family="Plex, Tahoma, Arial, sans-serif" style="direction:ltr">` +
            `<defs><marker id="tip" markerWidth="11" markerHeight="10" refX="10" refY="5" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0 0, 11 5, 0 10" fill="#3b4a6b"/></marker></defs>` +
            `<rect width="100%" height="100%" fill="#fff"/>${lines}${c.nodes.map(shape).join("")}${labels}</svg>`
    };
}

// ---------- الزر والنافذة ----------
const button = document.createElement("button");
button.id = "chartBtn";
button.type = "button";
button.className = "btn";
button.textContent = "مخطط";
button.title = "تحويل الخوارزمية إلى مخطط انسيابي";
document.getElementById("stepBtn").insertAdjacentElement("beforebegin", button);

const modal = document.createElement("div");
modal.id = "chartModal";
modal.className = "hidden";
modal.innerHTML = `<div class="chart-box" role="dialog" aria-label="المخطط الانسيابي">
  <div class="chart-head"><strong>المخطط الانسيابي</strong>
    <button type="button" data-do="out" aria-label="تصغير">−</button><button type="button" data-do="in" aria-label="تكبير">+</button>
    <button type="button" data-do="close" aria-label="إغلاق">×</button></div>
  <div class="chart-view" dir="ltr"></div>
  <div class="chart-actions">
    <button type="button" class="btn btn-primary" data-do="png">حفظ صورة</button>
    <button type="button" class="btn btn-light" data-do="json">ملف Flowchart DZ</button>
  </div></div>`;
document.body.appendChild(modal);
const view = modal.querySelector(".chart-view");
let current = null, scale = 1;

function show() {
    const svg = view.firstElementChild;
    svg.setAttribute("width", current.width * scale);
    svg.setAttribute("height", current.height * scale);
}
function download(blob, extension) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (current.program.title || "algorithme") + extension;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function savePNG() {
    const image = new Image();
    image.onload = () => {
        // حدّ لمساحة الصورة حتى تنجح في الهواتف
        const k = Math.min(2, Math.sqrt(12e6 / (current.width * current.height)));
        const canvas = document.createElement("canvas");
        canvas.width = current.width * k;
        canvas.height = current.height * k;
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => download(blob, ".png"));
    };
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(current.svg);
}

button.addEventListener("click", () => {
    let program;
    try { program = Algo.compile(code.value); }
    catch (error) { report(error); return; }
    current = { program, ...toSVG(program) };
    view.innerHTML = current.svg;
    modal.classList.remove("hidden");
    scale = Math.max(0.55, Math.min(1, (view.clientWidth - 16) / current.width));
    show();
    view.scrollTop = 0;
    view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
});
modal.addEventListener("click", e => {
    const action = e.target === modal ? "close" : e.target.dataset.do;
    if (action === "close") modal.classList.add("hidden");
    if (action === "in") { scale = Math.min(2, scale * 1.2); show(); }
    if (action === "out") { scale = Math.max(0.3, scale / 1.2); show(); }
    if (action === "png") savePNG();
    if (action === "json") download(new Blob([JSON.stringify(toProject(current.program), null, 2)], { type: "application/json" }), ".json");
});
document.addEventListener("keydown", e => { if (e.key === "Escape") modal.classList.add("hidden"); });

window.AlgoChart = { toProject, toSVG };
})();
