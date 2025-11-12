// Dashboard v3 (OBIX direct): Polls Niagara OBIX endpoints based on dashboard_service.json (vanilla JS only)
// - Reads ./dashboard_service.json for baseUrl, headers, and endpoints list
// - Fetches XML from Niagara, converts to JSON, extracts a display value, and updates {id}-display elements
// - Falls back to static_response XML when browser blocks due to CORS/self‑signed cert
//
// Notes:
// • Keep your Niagara host trusted in the browser; self‑signed certs/CORS may block direct calls.
// • If blocked, we auto-fallback to each endpoint.static_response (local XML) if available.
//
// Author: ChatGPT (v3 for OBIX)

// ===== DateTime =====
function updateDateTime() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const months = [
    "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"
  ];
  const month = months[now.getMonth()];
  const year = String(now.getFullYear()).slice(-2);
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12; hours = hours ? hours : 12;
  const timeStr = `${hours}:${minutes} ${ampm}`;
  const dateStr = `${day}-${month}-${year}`;
  const el = document.getElementById("datetime");
  if (el) el.textContent = `${dateStr} ${timeStr} ICT`;
}

// ===== Helpers =====
function safeGet(obj, path) {
  try { return path.reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj); }
  catch { return undefined; }
}

function delay(ms){ return new Promise(r=>setTimeout(r, ms)); }

// XML -> tiny JSON (attributes in "@", children by tag name; arrays for repeated tags)
function xmlToJson(node) {
  const obj = {};
  if (node.nodeType === 1) { // element
    if (node.attributes && node.attributes.length > 0) {
      obj["@"] = {};
      for (let i = 0; i < node.attributes.length; i++) {
        const a = node.attributes[i];
        // ignore xmlns to keep it small
        if (!/^xmlns(?::|$)/.test(a.name)) obj["@"][a.name] = a.value;
      }
    }
  } else if (node.nodeType === 3) { // text
    const text = node.nodeValue?.trim();
    if (text) return text;
  }
  // children
  if (node.hasChildNodes()) {
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      const name = child.nodeName;
      const jsonChild = xmlToJson(child);
      if (jsonChild === undefined || jsonChild === "") continue;
      if (typeof jsonChild === "string" && name === "#text") {
        // ignore raw text nodes with whitespace
        continue;
      }
      if (!obj[name]) obj[name] = jsonChild;
      else {
        if (!Array.isArray(obj[name])) obj[name] = [obj[name]];
        obj[name].push(jsonChild);
      }
    }
  }
  return obj;
}

// Try to compute a human display string from OBIX JSON
function getDisplayFromObixJson(rootTag, j) {
  const root = j[rootTag];
  if (!root) return "--";

  // 1) Prefer explicit 'display' attribute on the root or on known children
  const rootDisplay = safeGet(root, ["@", "display"]);
  if (rootDisplay) return rootDisplay;

  // 2) Try 'out' child display (StatusNumeric/Boolean often store display there)
  const outDisp = safeGet(root, ["out", "@", "display"]);
  if (outDisp) return outDisp;

  // 3) If bool with facets mapping, format true/false nicely
  const facetsVal = safeGet(root, ["str", "@", "val"]) // single 'str' node
    || (Array.isArray(root["str"]) 
        ? root["str"].find(x => safeGet(x, ["@", "name"]) === "facets")?.["@"]?.val
        : undefined);
  const valAttr = safeGet(root, ["@", "val"]) || safeGet(root, ["out", "@", "val"]);
  const unitAttr = safeGet(root, ["@", "unit"]) || safeGet(root, ["out", "@", "unit"]);

  if (typeof valAttr !== "undefined") {
    // Boolean pretty text
    if (valAttr === "true" || valAttr === "false") {
      if (facetsVal) {
        const mTrue = /trueText=s:([^|]+)/.exec(facetsVal);
        const mFalse = /falseText=s:([^|]+)/.exec(facetsVal);
        if (mTrue && mFalse) return valAttr === "true" ? mTrue[1] : mFalse[1];
      }
      return valAttr === "true" ? "true" : "false";
    }
    // Numeric + unit (strip obix:units/ and null)
    const unit = (unitAttr || "").replace("obix:units/","").replace("null","").trim();
    return unit ? `${valAttr} ${unit}` : String(valAttr);
  }

  // 4) Fallback to any child having '@.display'
  function findDisplay(o) {
    if (!o || typeof o !== "object") return null;
    if (o["@"]?.display) return o["@"].display;
    for (const k of Object.keys(o)) {
      if (k === "@") continue;
      const v = o[k];
      if (Array.isArray(v)) {
        for (const it of v) {
          const found = findDisplay(it);
          if (found) return found;
        }
      } else if (typeof v === "object") {
        const found = findDisplay(v);
        if (found) return found;
      }
    }
    return null;
  }
  const anyDisp = findDisplay(root);
  if (anyDisp) return anyDisp;

  return "--";
}

// Clean up Niagara's noise suffixes
const STRIP_TOKENS = [" {ok} @ 10", " {null} @ def", " {ok}", "{ok}", "{null}"];

// ===== OBIX fetchers =====
async function fetchText(url, fetchOpts) {
  const res = await fetch(url, fetchOpts);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}

// Try Niagara first; on failure (likely CORS/self-signed), fallback to static XML file if configured
async function fetchObixXmlOrFallback(ep, cfg) {
  const headers = Object.assign({}, cfg?.config?.defaultHeaders || {});
  // When hitting OBIX we prefer XML
  headers["Accept"] = "application/xml,text/xml,*/*";
  // Do NOT set Content-Type for GET unless needed
  delete headers["Content-Type"];

  const url = `${cfg.config.baseUrl}${ep.path}`;

  // Attempt direct OBIX
  try {
    const xml = await fetchText(url, {
      method: ep.method || "GET",
      headers,
      // Let browser include cookies if the host is same-origin or has cookies
      credentials: "include",
      cache: "no-cache",
      // mode "cors" is default; if server lacks CORS headers, this will throw in browser
    });
    return { source: "obix", xmlText: xml };
  } catch (err) {
    console.warn(`[OBIX] ${ep.id} direct fetch failed (${err && err.message}). Trying static_response...`);
    // Static fallback
    if (ep.static_response) {
      try {
        const xml = await fetchText(ep.static_response, {
          headers: { "Accept": "application/xml,text/xml,*/*" },
          cache: "no-cache",
        });
        return { source: "static", xmlText: xml };
      } catch (e2) {
        console.error(`[OBIX] ${ep.id} static_response failed: ${e2 && e2.message}`);
        throw e2;
      }
    }
    throw err;
  }
}

function xmlTextToJson(xmlText) {
  const dom = new DOMParser().parseFromString(xmlText, "application/xml");
  // If parsing error, DOMParser creates <parsererror> elements
  if (dom.getElementsByTagName("parsererror").length > 0) {
    throw new Error("XML parse error");
  }
  const root = dom.documentElement;
  const json = {};
  json[root.nodeName] = xmlToJson(root);
  return { json, rootTag: root.nodeName };
}

function extractDisplayStr(displayRaw) {
  let clean = String(displayRaw || "").trim();
  if (!clean) return "—";
  for (const tok of STRIP_TOKENS) clean = clean.replaceAll(tok, "");
  return clean.trim() || "—";
}

// ===== UI wiring =====
function updateEndpointDisplay(id, value) {
  const displayId = `${id}-display`;
  const clean = extractDisplayStr(value);

  // Meeting Room ON/OFF (valve_status)
  if (id === "valve_status") {
    const btnOn = document.getElementById("btn-on");
    const btnOff = document.getElementById("btn-off");
    if (btnOn && btnOff) {
      const isOpen = clean.toLowerCase() === "open";
      btnOn.classList.toggle("btn-on", isOpen);
      btnOn.classList.toggle("btn-off", !isOpen);
      btnOff.classList.toggle("btn-on", !isOpen);
      btnOff.classList.toggle("btn-off", isOpen);
    }
  }

  const els = document.querySelectorAll(`[id="${displayId}"]`);
  if (!els || els.length === 0) return;
  els.forEach(el => {
    const prev = el.textContent;
    if (String(prev) !== String(clean)) {
      el.classList.add("value-changing");
      el.textContent = clean;
      setTimeout(() => el.classList.remove("value-changing"), 400);
    }
  });
}

function updateConnectionStatus(status, message) {
  const statusEl = document.getElementById("connection-status");
  const statusText = document.getElementById("status-text");
  if (!statusEl || !statusText) return;

  statusEl.style.display = "block";
  statusText.textContent = message;

  switch (status) {
    case "connected": statusEl.style.background = "#48bb78"; break; // green
    case "connecting": statusEl.style.background = "#4299e1"; break; // blue
    case "error": statusEl.style.background = "#f56565"; break; // red
    default: statusEl.style.background = "#718096"; // gray
  }
}

// ===== Config & Polling =====
let gConfig = null;
let gEndpoints = [];
let abortController = null;

async function loadConfigAndEndpoints() {
  try {
    updateConnectionStatus("connecting", "Connecting to OBIX...");
    const cfg = await (await fetch("./config/dashboard_service.json", { cache: "no-cache" })).json();
    const all = (cfg.endpoints || []).filter(e => e && e.id && e.active);
    gConfig = cfg;
    gEndpoints = all;
    updateConnectionStatus("connected", `Loaded ${gEndpoints.length} endpoint(s)`);
    // Hide message later
    setTimeout(() => { const el = document.getElementById("connection-status"); if (el) el.style.display = "none"; }, 3000);
  } catch (err) {
    console.error("Failed to load dashboard_service.json:", err);
    updateConnectionStatus("error", "Failed to load dashboard_service.json");
    throw err;
  }
}

async function pollOnce() {
  if (!gEndpoints.length || !gConfig) return;
  if (abortController) abortController.abort();
  abortController = new AbortController();
  const { signal } = abortController;

  const tasks = gEndpoints.map(ep => async () => {
    if (signal.aborted) return;
    try {
      const { xmlText, source } = await fetchObixXmlOrFallback(ep, gConfig);
      const { json, rootTag } = xmlTextToJson(xmlText);
      const display = getDisplayFromObixJson(rootTag, json);
      updateEndpointDisplay(ep.id, display);
    } catch (e) {
      console.warn(`Endpoint ${ep.id} error:`, e && e.message);
    }
  });

  // Limit concurrency to avoid flooding Niagara
  const MAX_CONCURRENT = 6;
  await runWithConcurrency(tasks, MAX_CONCURRENT);
}

function runWithConcurrency(tasks, limit) {
  return new Promise(resolve => {
    let i = 0, running = 0;
    function next() {
      if (i === tasks.length && running === 0) { resolve(); return; }
      while (running < limit && i < tasks.length) {
        const task = tasks[i++];
        running++;
        Promise.resolve().then(task).catch(()=>{}).finally(()=>{ running--; next(); });
      }
    }
    next();
  });
}

async function startPolling() {
  await loadConfigAndEndpoints();
  async function loop() {
    await pollOnce();
    setTimeout(loop, 1000);
  }
  loop();
}

// ===== UI interactions =====
function initInteractions() {
  const btnOn = document.getElementById("btn-on");
  const btnOff = document.getElementById("btn-off");
  if (btnOn && btnOff) {
    btnOn.addEventListener("click", () => { btnOn.classList.add("active"); btnOff.classList.remove("active"); });
    btnOff.addEventListener("click", () => { btnOff.classList.add("active"); btnOn.classList.remove("active"); });
  }
  const navButtons = document.querySelectorAll(".nav-btn");
  navButtons.forEach(btn => btn.addEventListener("click", function() {
    navButtons.forEach(b => b.classList.remove("active"));
    this.classList.add("active");
  }));
  if (navButtons.length > 0) navButtons[0].classList.add("active");
}

// ===== Background image fallback =====
window.addEventListener("load", function() {
  const bgImage = document.getElementById("bg-image");
  if (bgImage) {
    bgImage.onerror = function() {
      console.error("Background image not found.");
      const bg = document.querySelector(".background-image");
      if (bg) bg.style.backgroundColor = "#2d3748";
    };
  }
});

// ===== Init =====
document.addEventListener("DOMContentLoaded", function() {
  updateDateTime();
  setInterval(updateDateTime, 60000);
  initInteractions();
  startPolling();
});
