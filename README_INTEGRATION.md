# 🖥️ Dashboard HTML Integration Guide

Panduan untuk mengintegrasikan dashboard HTML dengan FastAPI service.

## 📁 File Structure

```
aristawebview/
├── dashboard-standalone.html    # Dashboard HTML (standalone, tidak perlu Laravel)
├── dashboard.html              # Dashboard original (Laravel blade template)
└── assets/
    ├── dashboard-v2.js         # JavaScript yang telah diupdate untuk FastAPI
    ├── styles.css              # CSS styling
    └── bg1.jpeg                # Background image
```

---

## 🔧 Perubahan yang Telah Dilakukan

### 1. **JavaScript (dashboard-v2.js)**

#### Before (Laravel):
```javascript
const INDEX_URL = '/service/dashboard/';
const data = await fetchJson(`/service/dashboard/${ep.id}?source=remote`);
```

#### After (FastAPI):
```javascript
const BASE_URL = 'http://127.0.0.1:8000';
const INDEX_URL = `${BASE_URL}/service/dashboard`;
const source = 'static'; // or 'remote'
const url = `${BASE_URL}/service/dashboard/${ep.id}?source=${source}`;
```

### 2. **Data Parsing**

FastAPI mengembalikan data dalam struktur:
```json
{
  "id": "temp_to",
  "name": "AHU Temperature TEMP_TO",
  "meta": { ... },
  "source": "static",
  "data": {
    "real": {
      "@val": "26.5",
      "@display": "26.5 {ok} @ 10",
      "@unit": "obix:units/celsius"
    }
  }
}
```

JavaScript telah diupdate untuk parse struktur ini dengan benar.

### 3. **Connection Status**

Ditambahkan indicator status koneksi:
- 🟢 **Green**: Connected to FastAPI
- 🔵 **Blue**: Connecting...
- 🔴 **Red**: Connection Failed

---

## 🚀 Cara Menggunakan

### Option 1: Serve via FastAPI (Recommended)

1. **Copy folder `aristawebview` ke dalam project FastAPI**:
   ```bash
   cp -r /Users/dendy/Documents/python-project/service-monitoring-arista/aristawebview \
        /Users/dendy/Documents/python-project/service-monitoring-arista/aristawebmonitoring-python/
   ```

2. **Update `app/main.py` untuk serve static files**:
   ```python
   from fastapi.staticfiles import StaticFiles
   
   # Add after app initialization
   app.mount("/static", StaticFiles(directory="aristawebview"), name="static")
   ```

3. **Start FastAPI server**:
   ```bash
   cd aristawebmonitoring-python
   ./run_dev.sh
   ```

4. **Open dashboard**:
   ```
   http://127.0.0.1:8000/static/dashboard-standalone.html
   ```

### Option 2: Serve via Simple HTTP Server

1. **Start FastAPI** (terminal 1):
   ```bash
   cd aristawebmonitoring-python
   ./run_dev.sh
   ```

2. **Start HTTP server untuk HTML** (terminal 2):
   ```bash
   cd aristawebview
   python3 -m http.server 8080
   ```

3. **Open dashboard**:
   ```
   http://127.0.0.1:8080/dashboard-standalone.html
   ```

### Option 3: Open HTML File Directly (Development Only)

⚠️ **Note**: Browser CORS policy mungkin memblok request. Use Chrome with `--disable-web-security` atau gunakan Option 1/2.

```bash
# Open dengan browser
open aristawebview/dashboard-standalone.html
```

---

## ⚙️ Konfigurasi

### Mengubah Data Source

Edit `dashboard-v2.js` line ~95:

```javascript
async function pollOnce() {
    // ...
    const source = 'static'; // Ubah ke 'remote' untuk data real-time
    // ...
}
```

- **`static`**: Data dari file XML lokal (cepat, tidak perlu Niagara)
- **`remote`**: Data real-time dari Niagara system (perlu akses ke 192.168.1.19)

### Mengubah FastAPI URL

Edit `dashboard-v2.js` line ~42:

```javascript
const BASE_URL = 'http://127.0.0.1:8000'; // Ubah jika FastAPI di server lain
```

### Mengubah Polling Interval

Edit `dashboard-v2.js` line ~122:

```javascript
async function loop() {
    await pollOnce();
    setTimeout(loop, 1000); // 1000ms = 1 detik, ubah sesuai kebutuhan
}
```

---

## 🧪 Testing

### 1. Test FastAPI Running
```bash
curl http://127.0.0.1:8000/health
# Expected: {"status":"ok"}
```

### 2. Test Endpoints Available
```bash
curl http://127.0.0.1:8000/service/dashboard
# Expected: JSON with list of endpoints
```

### 3. Test Single Endpoint
```bash
curl http://127.0.0.1:8000/service/dashboard/temp_to
# Expected: JSON with temperature data
```

### 4. Open Dashboard
- Open browser: http://127.0.0.1:8000/static/dashboard-standalone.html
- Check console for errors (F12)
- Look for green "Connected" indicator
- Data should update every second

---

## 🔍 Troubleshooting

### Dashboard shows "Connection Failed"

**Problem**: JavaScript tidak bisa connect ke FastAPI

**Solutions**:
1. Pastikan FastAPI running di port 8000
2. Check console browser (F12) untuk error CORS
3. Pastikan `BASE_URL` di JavaScript benar

### Data tidak update / stuck di "--"

**Problem**: Endpoints tidak tersambung

**Solutions**:
1. Check browser console untuk error
2. Test endpoint manual: `curl http://127.0.0.1:8000/service/dashboard/temp_to`
3. Pastikan symbolic link `response/` ada di FastAPI project

### CORS Error di Browser Console

**Problem**: Browser memblok request cross-origin

**Solutions**:
1. **Best**: Serve HTML via FastAPI (Option 1)
2. FastAPI sudah include CORS middleware, pastikan allow_origins=['*']
3. Alternatif: Gunakan browser extension untuk bypass CORS

### Background image tidak muncul

**Problem**: Path image tidak benar

**Solutions**:
1. Pastikan file `assets/bg1.jpeg` ada
2. Check path di HTML: `<img src="assets/bg1.jpeg">`
3. Jika serve via FastAPI, path harus relative ke folder yang di-mount

---

## 📊 Endpoint Mapping

Dashboard menggunakan endpoint IDs berikut:

| Display Element | Endpoint ID | Type |
|----------------|-------------|------|
| Outdoor Temp | `temp_to` | Temperature |
| Outdoor Humidity | `humi_ho` | Humidity |
| Volume OA | `actual_flow_oa` | Flow |
| Supply Temp | `temp_t4` | Temperature |
| Supply Humidity | `humi_h4` | Humidity |
| Volume SA | `actual_flow_sa` | Flow |
| Ceiling Pipe | `thermocouple_4` | Temperature |
| Zone 1 Surface | `thermocouple_1` | Temperature |
| Zone 1 PMV | `pmv_zone1` | Comfort Index |
| Zone 2 Surface | `thermocouple_2` | Temperature |
| Zone 2 PMV | `pmv_zone2` | Comfort Index |
| Zone 3 Surface | `thermocouple_3` | Temperature |
| Zone 3 PMV | `pmv_zone3` | Comfort Index |
| Window Temp | `window_surface_temp` | Temperature |
| Wall Temp | `wall_surface_temp` | Temperature |
| Room Temp | `temp_tr` | Temperature |
| Room Humidity | `humi_hr` | Humidity |
| Room CO₂ | `co2_r` | CO2 |
| Floor Temp | `floor_surface_temp` | Temperature |
| Lighting Power | `kw_lighting` | Power |
| Outlet Power | `kw_power_otlet` | Power |
| AC Power | `kW_Tot_AC` | Power |
| Total Power | `kW_Tot_All` | Power |
| Rolling Avg | `RollingAvg` | Power |
| Rolling Avg 1 | `RollingAvg1` | Power |

---

## 🎨 Customization

### Menambah Display Element Baru

1. **Tambah HTML element** dengan ID pattern: `{endpoint_id}-display`
   ```html
   <span class="data-value" id="new_sensor-display">--</span>
   ```

2. **Pastikan endpoint ada** di `storage/private/dashboard_service.json`

3. JavaScript akan otomatis update element jika ID match

### Mengubah Styling

Edit `assets/styles.css` untuk customize tampilan.

### Mengubah Polling Behavior

Edit fungsi `pollOnce()` dan `startPolling()` di `dashboard-v2.js`.

---

## 📝 Notes

1. **Performance**: Polling setiap 1 detik untuk 25 endpoints = 25 requests/second
2. **Static Mode**: Lebih cepat, cocok untuk development dan testing
3. **Remote Mode**: Real-time data, perlu akses ke Niagara system
4. **CORS**: FastAPI sudah configured untuk allow all origins (development)
5. **Error Handling**: JavaScript akan log error ke console tapi tetap lanjut polling

---

## ✅ Checklist Setup

- [ ] FastAPI service running di port 8000
- [ ] Copy folder `aristawebview` ke project FastAPI
- [ ] Update `app/main.py` untuk mount static files
- [ ] Test endpoint: `curl http://127.0.0.1:8000/service/dashboard`
- [ ] Open dashboard di browser
- [ ] Check green "Connected" indicator
- [ ] Verify data updating (lihat console log)
- [ ] Test dengan source='static' dulu
- [ ] Jika perlu, ubah ke source='remote'

---

## 🆘 Get Help

Jika masih ada masalah:

1. Check FastAPI logs untuk error
2. Check browser console (F12) untuk JavaScript errors
3. Test API endpoints manual dengan curl
4. Verify file paths dan permissions
5. Check CORS configuration di FastAPI

---

**Last Updated**: November 10, 2025  
**Compatible with**: FastAPI Service v1.0.0  
**Status**: ✅ Ready to use
