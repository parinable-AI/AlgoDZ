const $ = id => document.getElementById(id);
const code = $("code"), highlight = $("highlight"), gutter = $("gutter"), lineMark = $("lineMark");
const output = $("output"), inputForm = $("inputForm"), input = $("input"), projectName = $("projectName");
const STORE = "algoDZ_project";

const TEMPLATE = `Algorithme exercice
Variable
    a : Entier;
Début
    
Fin
`;

const EXAMPLES = {
    "مساحة الدائرة": `Algorithme cercle
Constante
    pi = 3.14159;
Variable
    r, s : Réel;
Début
    Écrire("Donner le rayon");
    Lire(r);
    s ← pi * r ^ 2;
    Écrire("Surface = ", s);
Fin
`,
    "الشرط: Si Alors SiNon": `Algorithme signe
Variable
    x : Réel;
Début
    Lire(x);
    Si x > 0 Alors
        Écrire("Positif");
    SiNon Si x < 0 Alors
        Écrire("Négatif");
    SiNon
        Écrire("Nul");
    FinSi;
Fin
`,
    "الحلقة Pour": `Algorithme somme
Variable
    i, n, s : Entier;
Début
    Lire(n);
    s ← 0;
    Pour i de 1 à n Faire
        s ← s + i;
    FinPour;
    Écrire("Somme = ", s);
Fin
`,
    "الحلقة Tantque": `Algorithme chiffres
Variable
    n, c : Entier;
Début
    Lire(n);
    c ← 1;
    Tantque n >= 10 Faire
        n ← n div 10;
        c ← c + 1;
    FinTantque;
    Écrire("Nombre de chiffres : ", c);
Fin
`,
    "Répéter والقيم المنطقية": `Algorithme note
Variable
    note : Réel;
    admis : Booléen;
    mention : Chaîne de caractères;
Début
    Répéter
        Lire(note);
    Jusqu'à note >= 0 ET note <= 20;
    admis ← note >= 10;
    Si admis Alors
        mention ← "Admis";
    SiNon
        mention ← "Ajourné";
    FinSi;
    Écrire(mention);
Fin
`
};

// ---------- المحرر ----------
const KEYWORDS = new Set("algorithme var variable variables const constante constantes debut fin si alors sinon sinonsi finsi fsi pour de faire pas finpour fpour tantque tant que fintantque ftantque ftq repeter jusqua lire ecrire selon sqrt".split(" "));
const TYPES = new Set("entier entiers reel reels caractere caracteres chaine chaines booleen booleens".split(" "));
const LOGIC = new Set("et ou non vrai faux mod div".split(" "));
const escapeHtml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function paint() {
    const src = code.value;
    highlight.innerHTML = escapeHtml(src).replace(
        /(\/\/[^\n]*)|(Jusqu['’][àa])|("[^"\n]*"|'[^'\n]*')|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\p{M}\p{N}_]*)/giu,
        (m, comment, until, str, num, word) => {
            const w = word && Algo.norm(word);
            const cls = comment ? "c" : until ? "k" : str ? "s" : num ? "n"
                : KEYWORDS.has(w) ? "k" : TYPES.has(w) ? "t" : LOGIC.has(w) ? "l" : "";
            return cls ? `<i class="${cls}">${m}</i>` : m;
        }) + "\n ";
    gutter.textContent = src.split("\n").map((_, i) => i + 1).join("\n");
    syncScroll();
}

let marked = null;
function mark(line, kind = "") {
    marked = line;
    lineMark.className = line ? kind : "hidden";
    if (!line) return;
    const height = parseFloat(getComputedStyle(code).lineHeight);
    const top = 10 + (line - 1) * height;
    if (top < code.scrollTop || top + height > code.scrollTop + code.clientHeight)
        code.scrollTop = Math.max(0, top - code.clientHeight / 2);
    syncScroll();
}
function syncScroll() {
    highlight.scrollTop = gutter.scrollTop = code.scrollTop;
    highlight.scrollLeft = code.scrollLeft;
    if (marked) {
        const height = parseFloat(getComputedStyle(code).lineHeight);
        lineMark.style.top = `${10 + (marked - 1) * height - code.scrollTop}px`;
        lineMark.style.height = `${height}px`;
    }
}

function insert(snippet) {
    const [before, after = ""] = snippet.split("|");
    const start = code.selectionStart;
    const lineStart = code.value.lastIndexOf("\n", start - 1) + 1;
    const indent = code.value.slice(lineStart, start).match(/^[ \t]*/)[0];
    const text = (before + "\u0000" + after).replace(/\n/g, "\n" + indent);
    const caret = text.indexOf("\u0000");
    code.focus({ preventScroll: true });
    code.setRangeText(text.replace("\u0000", ""), start, code.selectionEnd, "end");
    code.selectionStart = code.selectionEnd = start + caret;
    changed();
}

[
    ["متغير Var", "Variable\n    | : Entier;"],
    ["ثابت Const", "Constante\n    | = ;"],
    ["Si", "Si | Alors\n    \nFinSi;"],
    ["Si … SiNon", "Si | Alors\n    \nSiNon\n    \nFinSi;"],
    ["Pour", "Pour | de 1 à 10 Faire\n    \nFinPour;"],
    ["Tantque", "Tantque | Faire\n    \nFinTantque;"],
    ["Répéter", "Répéter\n    |\nJusqu'à ;"],
    ["Lire", "Lire(|);"],
    ["Écrire", "Écrire(|);"]
].forEach(([label, snippet]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "shape-button";
    b.textContent = label;
    b.addEventListener("click", () => insert(snippet));
    $("palette").appendChild(b);
});

["←", "+", "-", "*", "/", "^", "Sqrt(|)", "(|)", "=", "<>", "<", ">", "<=", ">=", "ET", "OU", "NON", "div", "mod", "\"", ";"].forEach(s => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s === "Sqrt(|)" ? "√ Sqrt" : s.replace("|", " ");
    // منع فقدان موضع المؤشر (ولوحة المفاتيح في الهاتف)
    b.addEventListener("pointerdown", e => e.preventDefault());
    b.addEventListener("click", () => insert(/^[A-Za-z]+$/.test(s) ? `${s} ` : s === "\"" ? "\"|\"" : s));
    $("symbols").appendChild(b);
});

code.addEventListener("keydown", e => {
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); insert("    "); }
    if (e.key === "Enter" && !e.ctrlKey) {
        e.preventDefault();
        const line = code.value.slice(0, code.selectionStart).split("\n").pop();
        const opens = /(alors|faire|sinon|d[ée]but|r[ée]p[ée]ter|var(iables?)?|const(antes?)?)\s*$/i.test(line);
        insert("\n" + (opens ? "    " : ""));
    }
});
code.addEventListener("input", changed);
code.addEventListener("scroll", syncScroll);

// حروف وأرقام و _ فقط، والفراغ يصير _
const cleanName = name => name.replace(/\s+/g, "_").replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
const algorithmName = source => (source.match(/^\s*Algorithme[ \t]+([\p{L}\p{M}\p{N}_]+)/iu) || [])[1] || "algorithme";

function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ name: projectName.value, code: code.value })); return true; }
    catch { return false; }
}
function changed() {
    stop();
    paint();
    save();
}
function load(name, source) {
    projectName.value = cleanName(name);
    code.value = source;
    code.scrollTop = code.scrollLeft = 0;
    changed();
    clearConsole();
    setStatus("جاهز");
}

// ---------- التنفيذ ----------
let session = null; // { program, values, gen, running, waiting, timer, steps }

const setStatus = text => { $("statusText").textContent = text; };
function log(text, kind = "") {
    const line = document.createElement("div");
    line.className = kind;
    line.dir = "auto";
    line.textContent = text;
    output.appendChild(line);
    while (output.childElementCount > 500) output.firstChild.remove();
    output.scrollTop = output.scrollHeight;
}
function clearConsole() {
    output.textContent = "";
    $("vars").classList.add("hidden");
    $("varsEmpty").classList.remove("hidden");
}

function showVariables() {
    if (!session) return;
    const body = $("vars").tBodies[0];
    body.textContent = "";
    session.program.symbols.forEach(s => {
        const row = body.insertRow();
        row.insertCell().textContent = s.name;
        const value = row.insertCell();
        value.textContent = session.values.has(s.key) ? Algo.format(session.values.get(s.key)) : "—";
        value.title = (s.constant ? "ثابت، " : "") + Algo.TYPE_NAMES[s.type];
    });
    $("vars").classList.toggle("hidden", !body.rows.length);
    $("varsEmpty").classList.toggle("hidden", body.rows.length > 0);
}

function stop() {
    if (session) clearTimeout(session.timer);
    session = null;
    inputForm.classList.add("hidden");
    mark(null);
}

function report(error) {
    if (!(error instanceof Algo.AlgoError)) error = { message: "تعذر التنفيذ: " + error.message };
    const where = error.line ? `خطأ في السطر ${error.line}: ` : "";
    log(where + error.message, "error");
    stop();
    setStatus(where ? `خطأ في السطر ${error.line}` : "خطأ");
    if (error.line) mark(error.line, "bad");
}

function start() {
    stop();
    clearConsole();
    try {
        const program = Algo.compile(code.value);
        const values = new Map();
        session = { program, values, gen: Algo.execute(program, values), running: false, waiting: null, steps: 0 };
        return true;
    } catch (error) { report(error); return false; }
}

// ينفّذ حتى الحدث التالي؛ يعيد false إذا توقف التنفيذ (إدخال أو نهاية أو خطأ)
function advance(value) {
    try {
        const { value: event, done } = session.gen.next(value);
        if (done) {
            showVariables();
            stop();
            log("✓ انتهى التنفيذ", "success");
            setStatus("انتهى التنفيذ");
            return false;
        }
        session.line = event.line;
        if (event.output !== undefined) log(event.output, "result");
        if (event.input) {
            session.waiting = event.input;
            showVariables();
            mark(event.line);
            $("inputLabel").textContent = `${event.input.name} =`;
            inputForm.classList.remove("hidden");
            input.value = "";
            input.focus();
            setStatus(`أدخل قيمة ${event.input.name} (${Algo.TYPE_NAMES[event.input.type]})`);
            return false;
        }
        return true;
    } catch (error) { showVariables(); report(error); return false; }
}

// التنفيذ على دفعات حتى يبقى زر الإيقاف يعمل
function loop() {
    for (let i = 0; i < 2000; i++) {
        if (!advance()) return;
        if (++session.steps > 1000000) {
            report(new Algo.AlgoError("تجاوز التنفيذ مليون خطوة: تأكد أن الحلقة تنتهي", session.line));
            return;
        }
    }
    session.timer = setTimeout(loop, 0);
}

$("runBtn").addEventListener("click", () => {
    if (!session) { if (!start()) return; }
    else if (session.running) return;
    if (session.waiting) { input.focus(); return; }
    session.running = true;
    setStatus("جارٍ التنفيذ…");
    mark(null);
    loop();
});

$("stepBtn").addEventListener("click", () => {
    if (!session && !start()) return;
    if (session.waiting) { input.focus(); return; }
    clearTimeout(session.timer);
    session.running = false;
    if (advance()) {
        mark(session.line);
        showVariables();
        setStatus(`السطر ${session.line}`);
    }
});

$("stopBtn").addEventListener("click", () => {
    if (!session) return;
    showVariables();
    stop();
    log("تم إيقاف التنفيذ", "system");
    setStatus("متوقف");
});

inputForm.addEventListener("submit", e => {
    e.preventDefault();
    if (!session || !session.waiting) return;
    const variable = session.waiting;
    const value = Algo.parseInput(variable.type, input.value);
    if (value === undefined) {
        log(`القيمة «${input.value}» ليست من نوع ${Algo.TYPE_NAMES[variable.type]}، أعد الإدخال`, "error");
        input.select();
        return;
    }
    log(`${variable.name} = ${input.value}`, "variable");
    session.waiting = null;
    inputForm.classList.add("hidden");
    input.blur();
    if (advance(value)) {
        showVariables();
        if (session.running) { setStatus("جارٍ التنفيذ…"); mark(null); loop(); }
        else { mark(session.line); setStatus(`السطر ${session.line}`); }
    }
});
$("clearBtn").addEventListener("click", () => { output.textContent = ""; });

// ---------- الملفات ----------
Object.keys(EXAMPLES).forEach(name => $("examples").add(new Option(name, name)));
const keep = () => code.value === TEMPLATE || Object.values(EXAMPLES).includes(code.value) ||
    confirm("سيتم استبدال الخوارزمية الحالية. هل تريد المتابعة؟");

$("examples").addEventListener("change", e => {
    const name = e.target.value;
    e.target.value = "";
    if (name && keep()) load(algorithmName(EXAMPLES[name]), EXAMPLES[name]);
});
$("newBtn").addEventListener("click", () => { if (keep()) load(algorithmName(TEMPLATE), TEMPLATE); });
$("saveBtn").addEventListener("click", () => setStatus(save() ? "تم الحفظ على هذا الجهاز" : "تعذر الحفظ على هذا الجهاز"));
projectName.addEventListener("input", () => {
    const clean = cleanName(projectName.value);
    if (clean !== projectName.value) projectName.value = clean;
    save();
});
$("exportBtn").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([code.value], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = (projectName.value.trim() || "algorithme").replace(/[\\/:*?"<>|]/g, "_") + ".txt";
    a.click();
    URL.revokeObjectURL(url);
});
$("openBtn").addEventListener("click", () => { $("fileInput").value = ""; $("fileInput").click(); });
$("fileInput").addEventListener("change", async () => {
    const file = $("fileInput").files[0];
    if (file && keep()) load(file.name.replace(/\.(txt|algo)$/i, ""), await file.text());
});

let saved = null;
try { saved = JSON.parse(localStorage.getItem(STORE)); } catch { /* لا يوجد حفظ سابق */ }
if (saved && typeof saved.code === "string") load(saved.name || "", saved.code);
else load("cercle", EXAMPLES["مساحة الدائرة"]);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(console.error));
}
