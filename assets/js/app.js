const STOPS = ["api", 8, 12, 16, 24, 32, 48, 64, 128, "any"];
const STOP_LABELS = ["0", "8", "12", "16", "24", "32", "48", "64", "128", "all"];

const DEVICES = [
  { id: "computer", label: "Computer" },
  { id: "phone", label: "Phone" },
  { id: "all", label: "All" },
];

const USES = [
  { id: "anything", label: "Anything" },
  { id: "research", label: "Research & analysis" },
  { id: "coding", label: "Coding" },
  { id: "vision", label: "Reads images" },
  { id: "fast", label: "Fast & light" },
  { id: "reasoning", label: "Thinks step by step" },
];

const KINDS = [
  { id: "uncensored", label: "Uncensored" },
  { id: "original", label: "Originals" },
  { id: "all", label: "All" },
];

const FAMILIES = {
  qwen: { label: "Qwen", logo: "qwen" },
  gemma: { label: "Gemma", logo: "gemma" },
  llama: { label: "Llama", logo: "llama" },
  mistral: { label: "Mistral", logo: "mistral" },
  nvidia: { label: "NVIDIA", logo: "nvidia" },
  microsoft: { label: "Microsoft", logo: "microsoft" },
  deepseek: { label: "DeepSeek", logo: "deepseek" },
  glm: { label: "GLM", logo: "glm" },
  openai: { label: "OpenAI", logo: "openai" },
  inkling: { label: "Inkling", logo: "inkling" },
  seed: { label: "Seed", logo: "seed" },
  cohere: { label: "Cohere", logo: "cohere" },
  arcee: { label: "Arcee", logo: "other" },
  other: { label: "Model", logo: "other" },
};

const TAG_LABELS = {
  thinking: "thinks",
  vision: "vision",
  new: "new",
  popular: "popular",
  api: "api",
};

const state = {
  q: "",
  device: "all",
  memory: "any",
  use: "anything",
  kind: "all",
  sort: "benchmarks",
};

let models = [];
let loaded = false;
const byId = new Map();

const $ = (selector) => document.querySelector(selector);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function soft(value) {
  return esc(value).replace(/([./_-])/g, "$1&#8203;");
}

function formatScore(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const rounded = Math.round(Number(value) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatGb(value) {
  if (value == null) return "—";
  return Number.isInteger(value) ? String(value) : String(value);
}

function formatDownloads(value) {
  if (!value) return "";
  if (value >= 1000000) {
    const millions = value / 1000000;
    const shown = millions >= 100 ? millions.toFixed(0) : millions.toFixed(1);
    return `${shown.replace(/\.0$/, "")}M`;
  }
  if (value >= 1000) {
    const thousands = value / 1000;
    const shown = thousands >= 10 ? thousands.toFixed(0) : thousands.toFixed(1);
    return `${shown.replace(/\.0$/, "")}k`;
  }
  return String(value);
}

function resolveFamily(model) {
  if (model.family && FAMILIES[model.family] && model.family !== "other") return model.family;
  const hay = [model.name, model.base, model.maker, model.repo, model.family]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (hay.includes("deepseek")) return "deepseek";
  if (/\bphi[- ]?\d/.test(hay) || hay.includes("microsoft")) return "microsoft";
  if (hay.includes("qwen")) return "qwen";
  if (hay.includes("gemma")) return "gemma";
  if (hay.includes("llama") || hay.includes("meta")) return "llama";
  if (hay.includes("mistral") || hay.includes("mixtral")) return "mistral";
  if (hay.includes("nvidia") || hay.includes("nemotron")) return "nvidia";
  if (hay.includes("glm") || hay.includes("zhipu") || hay.includes("chatglm")) return "glm";
  if (hay.includes("openai") || hay.includes("gpt-oss")) return "openai";
  if (hay.includes("cohere")) return "cohere";
  return model.family && FAMILIES[model.family] ? model.family : "other";
}

function familyMeta(model) {
  return FAMILIES[resolveFamily(model)] || FAMILIES.other;
}

function iconSvg(model, className) {
  const meta = familyMeta(model);
  return `<img class="${className}" src="./assets/logos/${esc(meta.logo)}.svg" alt="" width="38" height="38">`;
}

function fitsDevice(model, device) {
  if (device === "phone") return model.devices.includes("phone");
  return true;
}

function fitsMemory(model, memory, device) {
  if (memory === "any") return true;
  if (memory === "api") return Boolean(model.api);
  const gb = Number(memory);
  if (!Number.isFinite(model.memoryGb)) return false;
  if (device === "phone") return model.memoryGb <= gb / 2;
  return model.memoryGb <= gb;
}

function fitsUse(model, use) {
  if (use === "anything") return true;
  return model.useCases.includes(use);
}

function fitsKind(model, kind) {
  if (kind === "all") return true;
  return model.kind === kind;
}

function fitsQuery(model, query) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const haystack = [
    model.name,
    model.maker,
    model.base,
    model.family,
    model.goodFor,
    model.repo,
    model.date,
    ...(model.tags || []),
    ...(model.useCases || []),
  ].join(" ").toLowerCase();
  return text.split(/\s+/).every((word) => haystack.includes(word));
}

function passes(model, overrides = {}) {
  const device = overrides.device ?? state.device;
  const memory = overrides.memory ?? state.memory;
  const use = overrides.use ?? state.use;
  const kind = overrides.kind ?? state.kind;
  const query = overrides.q ?? state.q;
  return fitsDevice(model, device)
    && fitsMemory(model, memory, device)
    && fitsUse(model, use)
    && fitsKind(model, kind)
    && fitsQuery(model, query);
}

function sortModels(list) {
  const sorted = list.slice();
  const desc = (getter) => (a, b) => {
    const left = getter(a);
    const right = getter(b);
    const leftMissing = left == null;
    const rightMissing = right == null;
    if (leftMissing && rightMissing) return a.rank - b.rank;
    if (leftMissing) return 1;
    if (rightMissing) return -1;
    if (right !== left) return right - left;
    return a.rank - b.rank;
  };
  if (state.sort === "reasoning") sorted.sort(desc((model) => model.scores.reasoning));
  else if (state.sort === "uncensored") sorted.sort(desc((model) => model.scores.answers));
  else if (state.sort === "downloads") sorted.sort(desc((model) => model.downloads));
  else if (state.sort === "size") {
    sorted.sort((a, b) => a.memoryGb - b.memoryGb || a.paramsB - b.paramsB || a.rank - b.rank);
  } else {
    sorted.sort((a, b) => a.rank - b.rank);
  }
  return sorted;
}

function countWhere(overrides) {
  return models.reduce((total, model) => total + (passes(model, overrides) ? 1 : 0), 0);
}

function heroLine(count) {
  const noun = count === 1 ? "model" : "models";
  const fit = count === 1 ? "fits" : "fit";
  if (state.memory === "api") return `${noun} you can call with no gpu`;
  if (state.memory === "any" && state.device === "phone") return `${noun} small enough for a phone`;
  if (state.memory === "any") return `${noun} in this directory`;
  if (state.device === "phone") return `${noun} ${fit} on a ${state.memory} GB phone`;
  return `${noun} ${fit} in ${state.memory} GB`;
}

function memoryLabel(memory) {
  if (memory === "any") return "any size";
  if (memory === "api") return "no gpu, use an api";
  return `${memory} GB`;
}

function stopIndex(memory) {
  const index = STOPS.findIndex((stop) => String(stop) === String(memory));
  return index === -1 ? STOPS.length - 1 : index;
}

function byline(model) {
  const parts = [];
  if (model.maker) parts.push(model.maker);
  if (model.base && model.base.toLowerCase() !== (model.name || "").toLowerCase()) parts.push(model.base);
  return parts.join(" · ");
}

function extraMemory(model) {
  const base = `Needs about ${formatGb(model.memoryGb)} GB of graphics or Mac memory`;
  if (!model.memoryNote || !model.memoryNote.startsWith(base)) return "";
  return model.memoryNote.slice(base.length).replace(/^[\s,.(]+/, "").replace(/\)?$/, "");
}

function readFromUrl() {
  const params = new URLSearchParams(location.search);
  const device = params.get("device");
  const memory = params.get("ram");
  const use = params.get("for");
  const kind = params.get("kind");
  const sort = params.get("sort");
  if (DEVICES.some((item) => item.id === device)) state.device = device;
  if (memory && STOPS.some((stop) => String(stop) === memory)) state.memory = memory === "api" || memory === "any" ? memory : Number(memory);
  if (USES.some((item) => item.id === use)) state.use = use;
  if (KINDS.some((item) => item.id === kind)) state.kind = kind;
  if (["benchmarks", "reasoning", "uncensored", "downloads", "size"].includes(sort)) state.sort = sort;
  state.q = params.get("q") || "";
}

function writeUrl() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.device !== "all") params.set("device", state.device);
  if (state.memory !== "any") params.set("ram", String(state.memory));
  if (state.use !== "anything") params.set("for", state.use);
  if (state.kind !== "all") params.set("kind", state.kind);
  if (state.sort !== "benchmarks") params.set("sort", state.sort);
  const query = params.toString();
  const next = query ? `${location.pathname}?${query}` : location.pathname;
  history.replaceState(null, "", next);
}

function filtersActive() {
  return Boolean(state.q) || state.device !== "all" || state.memory !== "any" || state.use !== "anything" || state.kind !== "all" || state.sort !== "benchmarks";
}

function makeButton(className, dataset, label, withCount) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  Object.entries(dataset).forEach(([key, value]) => {
    button.dataset[key] = value;
  });
  const name = document.createElement("span");
  name.className = "label";
  name.textContent = label;
  button.append(name);
  if (withCount) {
    const count = document.createElement("span");
    count.className = "count";
    button.append(count);
  }
  return button;
}

function buildControls() {
  const heroDevices = $("#hero-devices");
  const deviceSwitch = $("#device-switch");
  DEVICES.forEach((device) => {
    heroDevices.append(makeButton("seg", { device: device.id }, device.label, false));
    deviceSwitch.append(makeButton("seg", { device: device.id }, device.label, true));
  });

  const stops = $("#slider-stops");
  STOPS.forEach((stop, index) => {
    const button = makeButton("stop", { memory: String(stop) }, STOP_LABELS[index], false);
    if (stop === "api") button.title = "no gpu, use an api";
    if (stop === 64) button.title = "64 GB is a common Mac memory size";
    stops.append(button);
  });

  const memoryChips = $("#memory-chips");
  memoryChips.append(makeButton("chip", { memory: "any" }, "Show all", false));
  [8, 12, 16, 24, 32, 48, 64, 128].forEach((gb) => {
    memoryChips.append(makeButton("chip", { memory: String(gb) }, `${gb} GB`, false));
  });
  memoryChips.append(makeButton("chip", { memory: "api" }, "No GPU, use an API", false));

  const uses = $("#use-chips");
  USES.forEach((item) => uses.append(makeButton("chip", { use: item.id }, item.label, item.id !== "anything")));

  const kinds = $("#kind-chips");
  KINDS.forEach((item) => kinds.append(makeButton("chip", { kind: item.id }, item.label, true)));
}

function setPressed(selector, attr, current) {
  document.querySelectorAll(selector).forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset[attr] === String(current)));
  });
}

function updateControls() {
  setPressed("[data-device]", "device", state.device);
  setPressed("[data-memory]", "memory", state.memory);
  setPressed("[data-use]", "use", state.use);
  setPressed("[data-kind]", "kind", state.kind);

  document.querySelectorAll("#device-switch [data-device]").forEach((button) => {
    const count = countWhere({ device: button.dataset.device });
    button.querySelector(".count").textContent = ` ${count}`;
  });
  document.querySelectorAll("#use-chips [data-use]").forEach((button) => {
    if (button.dataset.use === "anything") return;
    button.querySelector(".count").textContent = ` ${countWhere({ use: button.dataset.use })}`;
  });
  document.querySelectorAll("#kind-chips [data-kind]").forEach((button) => {
    button.querySelector(".count").textContent = ` ${countWhere({ kind: button.dataset.kind })}`;
  });

  const slider = $("#memory-slider");
  const index = stopIndex(state.memory);
  slider.value = String(index);
  slider.setAttribute("aria-valuenow", String(index));
  slider.setAttribute("aria-valuetext", memoryLabel(state.memory));
  slider.style.setProperty("--fill", `${(index / (STOPS.length - 1)) * 100}%`);

  const search = $("#search");
  if (search.value !== state.q) search.value = state.q;
  $("#clear-search").hidden = !state.q;
  $("#sort").value = state.sort;
  $("#memory-label").textContent = state.device === "phone"
    ? "how much phone memory do you have?"
    : "what computer do you have?";
  $("#reset").hidden = !filtersActive();
}

function renderHero(visible) {
  $("#eyebrow-count").textContent = String(models.length);
  $("#fit-count").textContent = String(visible.length);
  $("#fit-line").textContent = heroLine(visible.length);
  $("#see-fits").textContent = visible.length === 1 ? "see the 1" : `see the ${visible.length}`;

  const families = [];
  visible.forEach((model) => {
    if (!families.includes(model.family)) families.push(model.family);
  });
  $("#hero-families").innerHTML = families.slice(0, 6).map((family) => {
    const sample = visible.find((model) => model.family === family);
    return iconSvg(sample, "family-icon");
  }).join("");

  if (state.device === "phone") {
    $("#picker-note").textContent = "on a phone the file wants to stay under about half your memory, so the app still has room.";
  } else if (state.memory === "api") {
    $("#picker-note").textContent = "no graphics card? these models are also offered through an api.";
  } else {
    $("#picker-note").textContent = "graphics memory, or a mac’s unified memory. smaller files fit more machines.";
  }
}

function renderStrip(visible) {
  const featured = visible.filter((model) => model.featured);
  const wrap = $("#strip-wrap");
  if (!featured.length) {
    wrap.hidden = true;
    $("#strip").innerHTML = "";
    return;
  }
  wrap.hidden = false;
  $("#strip").innerHTML = featured.map((model) => `
    <a class="strip-card" href="${esc(model.url)}" target="_blank" rel="noopener noreferrer">
      <span class="size">${esc(model.params || "")}${model.active ? ` · ${esc(model.active)} active` : ""}</span>
      <strong>${soft(model.name)}</strong>
      <span>${model.scores.uncensoredIq == null ? "not scored yet" : `${formatScore(model.scores.uncensoredIq)} iq`} · ${formatGb(model.memoryGb)} GB</span>
    </a>
  `).join("");
}

function cardHtml(model) {
  const tags = (model.tags || [])
    .filter((tag) => TAG_LABELS[tag])
    .map((tag) => `<span class="tag">${TAG_LABELS[tag]}</span>`)
    .join("");
  const downloads = formatDownloads(model.downloads);
  const original = model.original
    ? `<p class="original">original ${esc(model.original.name)} answers ${formatScore(model.original.answers)}/10</p>`
    : "";
  const extra = extraMemory(model);
  const longGood = (model.goodFor || "").length > 140;
  const commandLabel = model.command.startsWith("llama") ? "copy run command" : "copy install command";
  return `
    <article class="card" data-model-id="${esc(model.id)}">
      <div class="card-top">
        <span class="size-badge">${esc(model.params || "model")}${model.active ? `<small>${esc(model.active)} active</small>` : ""}</span>
        ${model.featured ? '<span class="tag">new</span>' : ""}
      </div>
      <div class="card-id">
        ${iconSvg(model, "family-icon")}
        <div>
          <h3 class="model-name">${soft(model.name)}</h3>
          <p class="byline">${esc(byline(model))}</p>
        </div>
      </div>
      ${tags ? `<div class="tags">${tags}</div>` : ""}
      <div class="scores">
        <div><b>${formatScore(model.scores.uncensoredIq)}</b><span>uncensored iq</span></div>
        <div><b>${formatScore(model.scores.reasoning)}</b><span>reasoning</span></div>
        <div><b>${formatScore(model.scores.answers)}${model.scores.answers == null ? "" : "/10"}</b><span>answers</span></div>
      </div>
      ${original}
      <div class="good">
        <p class="good-label">good for</p>
        <p>${esc(model.goodFor)}</p>
        ${longGood ? '<button type="button" class="more" data-more>more</button>' : ""}
      </div>
      <div class="meta">
        <span><strong>${formatGb(model.memoryGb)} GB</strong> memory</span>
        ${downloads ? `<span>${downloads} downloads</span>` : ""}
        ${model.date ? `<span>${esc(model.date)}</span>` : ""}
      </div>
      ${extra ? `<p class="original">${esc(extra)}</p>` : ""}
      <div class="actions">
        <a class="btn primary" href="${esc(model.url)}" target="_blank" rel="noopener noreferrer">Hugging Face
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        ${model.command ? `<button type="button" class="btn" data-copy="${esc(model.id)}">${commandLabel}</button>` : ""}
      </div>
    </article>
  `;
}

function renderGrid(visible) {
  const grid = $("#grid");
  if (!visible.length) {
    const hint = state.device === "phone"
      ? "nothing fits that phone memory. try 12 GB or 16 GB, or switch to all."
      : "nothing matches. clear a filter, pick more memory, or show all.";
    grid.innerHTML = `<div class="empty"><p>${hint}</p><button type="button" class="btn" id="empty-reset">clear filters</button></div>`;
    return;
  }
  grid.innerHTML = visible.map(cardHtml).join("");
}

function render() {
  if (!loaded) return;
  const visible = sortModels(models.filter((model) => passes(model)));
  updateControls();
  renderHero(visible);
  renderStrip(visible);
  renderGrid(visible);
  const noun = visible.length === 1 ? "model" : "models";
  $("#result-count").textContent = `${visible.length} ${noun}`;
  writeUrl();
}

function resetFilters() {
  state.q = "";
  state.device = "all";
  state.memory = "any";
  state.use = "anything";
  state.kind = "all";
  state.sort = "benchmarks";
  render();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    /* use a hidden field when the clipboard API is unavailable */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-999px";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  } catch {
    /* leave the button unchanged if both copy paths fail */
  }
}

function bind() {
  document.addEventListener("click", (event) => {
    const more = event.target.closest("[data-more]");
    if (more) {
      const card = more.closest(".card");
      const open = card.classList.toggle("open");
      more.textContent = open ? "less" : "more";
      return;
    }
    const copy = event.target.closest("[data-copy]");
    if (copy) {
      const model = byId.get(copy.dataset.copy);
      if (!model) return;
      copyText(model.command).then(() => {
        const original = copy.textContent;
        copy.textContent = "copied";
        setTimeout(() => {
          copy.textContent = original;
        }, 1200);
      });
      return;
    }
    if (event.target.closest("#reset") || event.target.closest("#empty-reset")) {
      resetFilters();
      return;
    }
    if (event.target.closest("#clear-search")) {
      state.q = "";
      render();
      $("#search").focus();
      return;
    }
    if (event.target.closest("#see-fits")) return;

    const device = event.target.closest("[data-device]");
    if (device) {
      state.device = device.dataset.device;
      render();
      return;
    }
    const memory = event.target.closest("[data-memory]");
    if (memory) {
      const value = memory.dataset.memory;
      state.memory = value === "any" || value === "api" ? value : Number(value);
      render();
      return;
    }
    const use = event.target.closest("[data-use]");
    if (use) {
      state.use = use.dataset.use;
      render();
      return;
    }
    const kind = event.target.closest("[data-kind]");
    if (kind) {
      state.kind = kind.dataset.kind;
      render();
    }
  });

  $("#memory-slider").addEventListener("input", (event) => {
    const next = STOPS[Number(event.target.value)];
    state.memory = next === "api" || next === "any" ? next : Number(next);
    render();
  });
  $("#search").addEventListener("input", (event) => {
    state.q = event.target.value;
    render();
  });
  $("#sort").addEventListener("change", (event) => {
    state.sort = event.target.value;
    render();
  });
}

function setupFollowPop() {
  const pop = $("#follow-pop");
  const close = $("#follow-pop-close");
  if (!pop || !close) return;

  const hide = () => {
    pop.classList.remove("is-visible");
    window.setTimeout(() => {
      pop.hidden = true;
    }, 280);
  };

  close.addEventListener("click", hide);

  window.setTimeout(() => {
    pop.hidden = false;
    window.requestAnimationFrame(() => {
      pop.classList.add("is-visible");
    });
  }, 1200);
}

async function init() {
  buildControls();
  bind();
  setupFollowPop();
  try {
    const response = await fetch(new URL("./data/directory.json", document.baseURI));
    if (!response.ok) throw new Error(`catalog ${response.status}`);
    const catalog = await response.json();
    models = catalog.models || [];
    models.forEach((model) => byId.set(model.id, model));
    readFromUrl();
    loaded = true;
    render();
  } catch (error) {
    console.error(error);
    $("#result-count").textContent = "couldn’t load the catalog.";
    $("#fit-count").textContent = "—";
    $("#fit-line").textContent = "the model list didn’t load";
  }
}

init();
