// Página de envio dos convites.
// Monta a mensagem com os nomes, abre o WhatsApp (ou copia) e guarda neste
// aparelho a lista de convidados e quem já recebeu. Não usa servidor.

const STORAGE = "lina85-envio";

// Endereço enviado aos convidados. É um caminho próprio (/convite) para o
// WhatsApp gerar uma prévia nova, com a capa, em vez de reaproveitar a prévia
// antiga (sem imagem) que ele guardou do endereço principal.
const INVITE_URL = `${location.origin}/convite`;

const DEFAULT_TEMPLATE =
  "*{nomes}*\n\n" +
  "Será uma alegria ter {vocês} ao nosso lado para brindar à vida e guardar uma linda lembrança desse dia tão especial.";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ==========================================================================
   Estado salvo no aparelho
   ========================================================================== */
const state = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) || "null");
    if (saved && Array.isArray(saved.guests)) return { template: DEFAULT_TEMPLATE, filter: "pendentes", ...saved };
  } catch (_) { /* armazenamento indisponível */ }
  return { guests: [], template: DEFAULT_TEMPLATE, filter: "pendentes" };
}

function save() {
  try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch (_) { /* modo privado */ }
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ==========================================================================
   Mensagem
   ========================================================================== */
// "João e Priscila", "Ana, Rui", "Família Souza" → plural ("vocês").
const isPlural = names => /\s(e|&)\s|,|fam[ií]lia/i.test(names);

function buildMessage(names, template = state.template) {
  const n = names.trim() || "Nomes dos convidados";
  // Campo vazio (só na prévia) usa o plural, que é o caso mais comum.
  const voce = !names.trim() || isPlural(n) ? "vocês" : "você";
  const text = template
    .replaceAll("{nomes}", n)
    .replaceAll("{vocês}", voce)
    .replaceAll("{voces}", voce)
    .trim();
  return `${text}\n\n${INVITE_URL}`;
}

/* ---------- Telefone ---------- */
// Aceita "(98) 98888-7777", "98988887777", "+55 98 98888-7777"…
function normalizePhone(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) return digits;
  return null; // inválido
}

function formatPhone(intl) {
  if (!intl) return "";
  const d = intl.slice(2);
  return d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

// Link do aplicativo (whatsapp://), que abre o app direto — o wa.me é um link
// de site e às vezes cai no WhatsApp Web.
const whatsappAppUrl = (phone, text) =>
  `whatsapp://send?${phone ? `phone=${phone}&` : ""}text=${encodeURIComponent(text)}`;

/* ---------- Ações ---------- */
function openWhatsApp(guest) {
  location.href = whatsappAppUrl(guest.tel, buildMessage(guest.nomes));
  markSent(guest, true);
}

async function copyMessage(guest) {
  const text = buildMessage(guest.nomes);
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    // Alternativa para navegadores sem acesso à área de transferência.
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Mensagem copiada");
}

function markSent(guest, sent) {
  guest.sentAt = sent ? new Date().toISOString() : null;
  save();
  renderList();
}

/* ==========================================================================
   Lista
   ========================================================================== */
function findOrAdd(nomes, tel) {
  const key = nomes.trim().toLowerCase();
  let guest = state.guests.find(g => g.nomes.trim().toLowerCase() === key && (g.tel || "") === (tel || ""));
  if (!guest) {
    guest = { id: newId(), nomes: nomes.trim(), tel: tel || "", sentAt: null, createdAt: new Date().toISOString() };
    state.guests.unshift(guest);
    save();
  }
  return guest;
}

const ICONS = {
  wa: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 .9A7 7 0 0 0 2 11.6L1 15l3.5-.9A7 7 0 1 0 8 .9Zm0 12.8a5.8 5.8 0 0 1-3-.8l-.2-.1-2 .5.5-2-.1-.2A5.8 5.8 0 1 1 8 13.7Zm3.2-4.3c-.2-.1-1-.5-1.2-.5s-.3-.1-.4.1l-.6.7c-.1.1-.2.1-.4 0a4.7 4.7 0 0 1-2.3-2c-.2-.3.2-.3.5-1 .1-.1 0-.2 0-.3l-.5-1.3c-.2-.3-.3-.3-.4-.3h-.4a.7.7 0 0 0-.5.3 2.2 2.2 0 0 0-.7 1.6 3.8 3.8 0 0 0 .8 2 8.6 8.6 0 0 0 3.3 2.9c1.2.5 1.7.6 2.3.5a2 2 0 0 0 1.3-.9 1.6 1.6 0 0 0 .1-.9c0-.1-.2-.2-.4-.3Z"/></svg>',
  copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>',
  check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 8.5 3 3 7-7"/></svg>',
  undo: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 6h6.5a3.5 3.5 0 0 1 0 7H6"/><path d="M6.5 3.5 4 6l2.5 2.5"/></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.7 9h6.6l.7-9"/></svg>',
};

function iconButton(icon, label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "icon-btn";
  b.innerHTML = ICONS[icon];
  b.setAttribute("aria-label", label);
  b.title = label;
  b.addEventListener("click", onClick);
  return b;
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function renderList() {
  const list = $("[data-list]");
  const empty = $("[data-empty]");
  const sent = state.guests.filter(g => g.sentAt).length;
  const pending = state.guests.length - sent;

  $("[data-counts]").textContent = state.guests.length
    ? `${sent} de ${state.guests.length} enviados`
    : "";

  $$(".tab").forEach(t => {
    const active = t.dataset.filter === state.filter;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", String(active));
  });

  const visible = state.guests.filter(g =>
    state.filter === "todos" ? true : state.filter === "enviados" ? g.sentAt : !g.sentAt);

  list.replaceChildren(...visible.map(guest => {
    const li = document.createElement("li");
    li.className = `item${guest.sentAt ? " is-sent" : ""}`;

    const info = document.createElement("div");
    info.className = "item-info";
    const name = document.createElement("p");
    name.className = "item-name";
    name.textContent = guest.nomes;
    const meta = document.createElement("p");
    meta.className = "item-meta";
    const parts = [];
    if (guest.tel) parts.push(formatPhone(guest.tel));
    meta.textContent = parts.join(" · ");
    if (guest.sentAt) {
      const s = document.createElement("span");
      s.className = "sent";
      s.textContent = `${parts.length ? " · " : ""}✓ enviado ${dateFmt.format(new Date(guest.sentAt))}`;
      meta.appendChild(s);
    }
    info.append(name, meta);

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.append(
      iconButton("wa", "Enviar no WhatsApp", () => openWhatsApp(guest)),
      iconButton("copy", "Copiar mensagem", () => copyMessage(guest)),
      guest.sentAt
        ? iconButton("undo", "Marcar como não enviado", () => markSent(guest, false))
        : iconButton("check", "Marcar como enviado", () => markSent(guest, true)),
      iconButton("trash", "Remover da lista", () => {
        if (!confirm(`Remover “${guest.nomes}” da lista?`)) return;
        state.guests = state.guests.filter(g => g.id !== guest.id);
        save();
        renderList();
      }),
    );

    li.append(info, actions);
    return li;
  }));

  empty.hidden = visible.length > 0;
  empty.textContent = !state.guests.length
    ? "Nenhum convidado ainda. Adicione acima ou cole uma lista abaixo."
    : state.filter === "pendentes"
      ? (pending ? "" : "Todos os convites foram enviados. ✨")
      : "Nenhum convite enviado ainda.";
}

/* ==========================================================================
   Prévia
   ========================================================================== */
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function renderPreview() {
  const html = escapeHtml(buildMessage($("#nomes").value))
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")              // *negrito* do WhatsApp
    .replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  $("[data-preview]").innerHTML = html;
}

/* ==========================================================================
   Aviso rápido
   ========================================================================== */
let toastTimer;
function toast(text) {
  const el = $("[data-toast]");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ==========================================================================
   Formulário "Novo convite"
   ========================================================================== */
function readForm() {
  const nomesEl = $("#nomes");
  const telEl = $("#telefone");
  const nomes = nomesEl.value.trim();
  const tel = normalizePhone(telEl.value);

  nomesEl.classList.toggle("is-invalid", !nomes);
  telEl.classList.toggle("is-invalid", tel === null);

  if (!nomes) { nomesEl.focus(); toast("Digite os nomes dos convidados"); return null; }
  if (tel === null) { telEl.focus(); toast("Confira o telefone (com DDD)"); return null; }
  return { nomes, tel };
}

function clearForm() {
  $("#nomes").value = "";
  $("#telefone").value = "";
  renderPreview();
}

function initForm() {
  const form = $("#novo");

  $("#nomes").addEventListener("input", e => {
    e.target.classList.remove("is-invalid");
    renderPreview();
  });
  $("#telefone").addEventListener("input", e => e.target.classList.remove("is-invalid"));

  form.addEventListener("submit", e => {
    e.preventDefault();
    const data = readForm();
    if (!data) return;
    openWhatsApp(findOrAdd(data.nomes, data.tel));
    clearForm();
  });

  $('[data-action="copy"]').addEventListener("click", () => {
    const data = readForm();
    if (!data) return;
    findOrAdd(data.nomes, data.tel);
    copyMessage({ nomes: data.nomes });
    renderList();
  });

  $('[data-action="add"]').addEventListener("click", () => {
    const data = readForm();
    if (!data) return;
    findOrAdd(data.nomes, data.tel);
    clearForm();
    state.filter = "pendentes";
    save();
    renderList();
    toast("Adicionado à lista");
  });
}

/* ==========================================================================
   Adicionar vários
   ========================================================================== */
// "João e Priscila 98 98888-7777" → nomes + telefone (opcional, no fim da linha)
function parseLine(line) {
  const m = line.match(/^(.*?)[\s\-–—;:,]*(\+?[\d(][\d\s().-]{8,}\d)\s*$/);
  if (m) {
    const tel = normalizePhone(m[2]);
    if (tel) return { nomes: m[1].trim(), tel };
  }
  return { nomes: line.trim(), tel: "" };
}

function initBulk() {
  $('[data-action="bulk"]').addEventListener("click", () => {
    const area = $("[data-bulk]");
    const lines = area.value.split("\n").map(l => l.trim()).filter(Boolean);
    if (!lines.length) { toast("Cole a lista primeiro"); return; }

    const before = state.guests.length;
    lines.map(parseLine).filter(g => g.nomes).reverse().forEach(g => findOrAdd(g.nomes, g.tel));
    const added = state.guests.length - before;

    area.value = "";
    state.filter = "pendentes";
    save();
    renderList();
    toast(added === 1 ? "1 convite adicionado" : `${added} convites adicionados`);
  });
}

/* ==========================================================================
   Texto da mensagem
   ========================================================================== */
function initTemplate() {
  const area = $("[data-template]");
  area.value = state.template;

  area.addEventListener("input", () => {
    state.template = area.value;
    save();
    renderPreview();
  });

  $('[data-action="reset-template"]').addEventListener("click", () => {
    state.template = DEFAULT_TEMPLATE;
    area.value = DEFAULT_TEMPLATE;
    save();
    renderPreview();
    toast("Texto original restaurado");
  });
}

/* ==========================================================================
   Início
   ========================================================================== */
$$(".tab").forEach(tab => tab.addEventListener("click", () => {
  state.filter = tab.dataset.filter;
  save();
  renderList();
}));

initForm();
initBulk();
initTemplate();
renderPreview();
renderList();
