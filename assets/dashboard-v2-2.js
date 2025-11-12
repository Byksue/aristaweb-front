// Dashboard v2: Polls DashboardServiceController endpoints and updates UI

// ===== DateTime =====
function updateDateTime() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[now.getMonth()];
    const year = String(now.getFullYear()).slice(-2);
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const timeStr = `${hours}:${minutes} ${ampm}`;
    const dateStr = `${day}-${month}-${year}`;
    const el = document.getElementById('datetime');
    if (el) el.textContent = `${dateStr} ${timeStr} ICT`;
}

// ===== Helpers =====
function safeGet(obj, path) {
    try {
        return path.reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
    } catch (_) { return undefined; }
}

async function fetchJson(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

function runWithConcurrency(tasks, limit) {
    return new Promise(resolve => {
        let i = 0, running = 0;
        function next() {
            if (i === tasks.length && running === 0) { resolve(); return; }
            while (running < limit && i < tasks.length) {
                const task = tasks[i++];
                running++;
                Promise.resolve().then(task).finally(() => { running--; next(); });
            }
        }
        next();
    });
}

// ===== Endpoint polling =====
// Update BASE_URL to point to FastAPI service
const BASE_URL = 'http://127.0.0.1:8000';
const INDEX_URL = `${BASE_URL}/service/dashboard`;
const MAX_CONCURRENT = 10;
let endpoints = [];
let delString = [" {ok} @ 10", " {null} @ def", " {ok}"]
let abortController = null;

// function renderEndpoints(eps) {
//     const container = document.getElementById('endpoints-content');
//     if (!container) return;
//     container.innerHTML = '';
//     eps.forEach(ep => {
//         const row = document.createElement('div');
//         row.className = 'data-row';
//         const label = document.createElement('span');
//         label.className = 'data-label';
//         label.textContent = ep.name || ep.id;
//         const values = document.createElement('div');
//         values.className = 'data-values';
//         const val = document.createElement('span');
//         val.className = 'data-value';
//         val.id = `ep-${ep.id}-display`;
//         val.textContent = '--';
//         values.appendChild(val);
//         row.appendChild(label);
//         row.appendChild(values);
//         container.appendChild(row);
//     });
// }

function getDisplayValue(resp) {
    // FastAPI returns data in { id, name, meta, source, data } structure
    // The actual sensor value can be in various data types: data.real, data.bool, data.int, etc.
    
    const data = resp.data;
    if (!data) {
        // Fallback to old paths for backward compatibility
        const d1 = safeGet(resp, ['data', '@attributes', 'display']);
        const d2 = safeGet(resp, ['data', 'attributes', 'display']);
        const d3 = safeGet(resp, ['@attributes', 'display']);
        const d4 = resp.display ?? resp.value ?? safeGet(resp, ['data', 'value']);
        return d1 ?? d2 ?? d3 ?? d4 ?? '--';
    }
    
    // Try different data types: real, bool, int, enum, str
    const dataTypes = ['real', 'bool', 'int', 'enum', 'str'];
    
    for (const type of dataTypes) {
        const typeData = data[type];
        if (typeData) {
            // Check for @display attribute first (most formatted)
            const display = typeData['@display'];
            if (display) return display;
            
            // Check for @val attribute
            const val = typeData['@val'];
            if (val !== undefined) {
                // For boolean values, convert to text
                if (type === 'bool') {
                    // Try to get facets for true/false text
                    const facets = safeGet(typeData, ['str', 0, '@val']);
                    if (facets) {
                        const match = facets.match(/trueText=s:([^|]+)\|falseText=s:([^|]+)/);
                        if (match) {
                            const trueText = match[1];
                            const falseText = match[2];
                            return val === 'true' ? trueText : falseText;
                        }
                    }
                    // Default boolean text
                    return val === 'true' ? 'true' : 'false';
                }
                
                // For numeric values, add unit if available
                if (type === 'real' || type === 'int') {
                    const unit = typeData['@unit'] || '';
                    const unitStr = unit.replace('obix:units/', '').replace('null', '');
                    return unitStr ? `${val} ${unitStr}` : val;
                }
                
                // For other types, return value as-is
                return val;
            }
        }
    }
    
    // Fallback to old paths for backward compatibility
    const d1 = safeGet(resp, ['data', '@attributes', 'display']);
    const d2 = safeGet(resp, ['data', 'attributes', 'display']);
    const d3 = safeGet(resp, ['@attributes', 'display']);
    const d4 = resp.display ?? resp.value ?? safeGet(resp, ['data', 'value']);
    
    return d1 ?? d2 ?? d3 ?? d4 ?? '--';
}

function updateEndpointDisplay(id, value) {
    // console.log('Updating display for endpoint', id, value);
    const clean = String(value || '').replaceAll(new RegExp(delString.join('|'), 'g'), '').trim();

    // Meeting Room control based on valve_status endpoint (runs regardless of display element presence)
    if (id === 'valve_status') {
        const btnOn = document.getElementById('btn-on');
        const btnOff = document.getElementById('btn-off');
        if (btnOn && btnOff) {
            const isOpen = clean.toLowerCase() === 'open';
            // If Open → btn-on has class 'btn-on' and btn-off has class 'btn-off'
            // Else (Closed or others) → inverse
            btnOn.classList.toggle('btn-on', isOpen);
            btnOn.classList.toggle('btn-off', !isOpen);
            btnOff.classList.toggle('btn-on', !isOpen);
            btnOff.classList.toggle('btn-off', isOpen);
        }
    }

    // Update any display element if present
    const displayId = `${id}-display`;
    const els = document.querySelectorAll(`[id="${displayId}"]`);
    if (!els || els.length === 0) return;
    els.forEach(el => {
        const prev = el.textContent;
        if (String(prev) !== String(value)) {
            el.classList.add('value-changing');
            el.textContent = clean || '—';
            setTimeout(() => el.classList.remove('value-changing'), 400);
        }
    });
}

async function loadEndpoints() {
    try {
        updateConnectionStatus('connecting', 'Connecting...');
        const data = await fetchJson(INDEX_URL);
        const eps = data.endpoints || safeGet(data, ['data', 'endpoints']) || [];
        endpoints = (eps || []).filter(e => e && e.id);
        console.log('Loaded endpoints:', endpoints.length, 'endpoints');
        updateConnectionStatus('connected', 'Connected to FastAPI');
        // Hide status after 3 seconds
        setTimeout(() => {
            const statusEl = document.getElementById('connection-status');
            if (statusEl) statusEl.style.display = 'none';
        }, 3000);
    } catch (err) {
        console.error('Failed to load endpoints:', err);
        updateConnectionStatus('error', 'Connection Failed - Check if FastAPI is running');
    }
}

async function pollOnce() {
    if (!endpoints.length) return;
    if (abortController) abortController.abort();
    abortController = new AbortController();
    const signal = abortController.signal;
    const tasks = endpoints.map(ep => async () => {
        try {
            // FastAPI endpoint structure: /service/dashboard/{id}?source=static or source=remote
            // Use 'static' for faster response during development, change to 'remote' for live data
            const source = 'remote'; // Change to 'remote' when Niagara system is accessible
            const url = `${BASE_URL}/service/dashboard/${encodeURIComponent(ep.id)}?source=${source}`;
            const data = await fetchJson(url, { signal });
            const display = getDisplayValue(data);
            updateEndpointDisplay(ep.id, display);
        } catch (err) {
            if (err.name === 'AbortError') return;
            console.warn(`Endpoint ${ep.id} fetch error:`, err);
        }
    });
    await runWithConcurrency(tasks, MAX_CONCURRENT);
}

async function startPolling() {
    await loadEndpoints();
    async function loop() {
        await pollOnce();
        setTimeout(loop, 1000);
    }
    loop();
}

// ===== UI interactions =====
function updateConnectionStatus(status, message) {
    const statusEl = document.getElementById('connection-status');
    const statusText = document.getElementById('status-text');
    if (!statusEl || !statusText) return;
    
    statusEl.style.display = 'block';
    statusText.textContent = message;
    
    // Update colors based on status
    switch(status) {
        case 'connected':
            statusEl.style.background = '#48bb78'; // green
            break;
        case 'connecting':
            statusEl.style.background = '#4299e1'; // blue
            break;
        case 'error':
            statusEl.style.background = '#f56565'; // red
            break;
        default:
            statusEl.style.background = '#718096'; // gray
    }
}

function initInteractions() {
    const btnOn = document.getElementById('btn-on');
    const btnOff = document.getElementById('btn-off');
    if (btnOn && btnOff) {
        btnOn.addEventListener('click', () => { btnOn.classList.add('active'); btnOff.classList.remove('active'); });
        btnOff.addEventListener('click', () => { btnOff.classList.add('active'); btnOn.classList.remove('active'); });
    }
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => btn.addEventListener('click', function() {
        navButtons.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
    }));
    if (navButtons.length > 0) navButtons[0].classList.add('active');
}

// ===== Background image fallback =====
window.addEventListener('load', function() {
    const bgImage = document.getElementById('bg-image');
    if (bgImage) {
        bgImage.onerror = function() {
            console.error('Background image not found.');
            const bg = document.querySelector('.background-image');
            if (bg) bg.style.backgroundColor = '#2d3748';
        };
    }
});

// ===== Init =====
document.addEventListener('DOMContentLoaded', function() {
    updateDateTime();
    setInterval(updateDateTime, 60000);
    initInteractions();
    startPolling();
});