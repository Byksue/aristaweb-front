// Update DateTime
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
    hours = hours ? hours : 12; // 0 should be 12
    const timeStr = `${hours}:${minutes} ${ampm}`;
    
    const dateStr = `${day}-${month}-${year}`;
    
    const datetimeElement = document.getElementById('datetime');
    if (datetimeElement) {
        datetimeElement.textContent = `${dateStr} ${timeStr} ICT`;
    }
}

// Update datetime every minute
updateDateTime();
setInterval(updateDateTime, 60000);

// ==================== RANDOM VALUE SIMULATION ====================

// Helper function to generate random value within range
function randomInRange(min, max, decimals = 1) {
    const value = Math.random() * (max - min) + min;
    return parseFloat(value.toFixed(decimals));
}

// Helper function to update value with smooth animation
function updateValue(element, newValue, suffix = '', decimals = 1) {
    if (!element) return;
    
    // Get current value from dataset or parse from text
    let currentValue = parseFloat(element.dataset.currentValue);
    if (isNaN(currentValue)) {
        const text = element.textContent || '';
        currentValue = parseFloat(text.replace(/[^\d.-]/g, ''));
        if (isNaN(currentValue)) currentValue = newValue;
    }
    
    // Store new value
    element.dataset.currentValue = newValue.toFixed(decimals);
    
    // Add animation class
    element.classList.add('value-changing');
    
    // Update value with smooth transition
    const steps = 12;
    const increment = (newValue - currentValue) / steps;
    let step = 0;
    
    const animate = () => {
        step++;
        const value = currentValue + (increment * step);
        
        if (step < steps) {
            element.textContent = value.toFixed(decimals) + suffix;
            requestAnimationFrame(animate);
        } else {
            element.textContent = newValue.toFixed(decimals) + suffix;
            setTimeout(() => {
                element.classList.remove('value-changing');
            }, 400);
        }
    };
    
    animate();
}

// Update OA Condition & Volume
function updateOACondition() {
    const oaPanel = document.querySelector('.oa-panel');
    if (!oaPanel) return;
    
    const tempElement = oaPanel.querySelectorAll('.data-value')[0];
    const humidityElement = oaPanel.querySelectorAll('.data-value')[1];
    const volumeElement = oaPanel.querySelectorAll('.data-value')[2];
    
    // Outdoor temperature: 28-32°C
    const newTemp = randomInRange(28, 32);
    updateValue(tempElement, newTemp, ' °C');
    
    // Humidity: 65-75%
    const newHumidity = randomInRange(65, 75);
    updateValue(humidityElement, newHumidity, ' %');
    
    // Volume: 110-130 m³/hr
    const newVolume = Math.round(randomInRange(110, 130));
    if (volumeElement) {
        volumeElement.textContent = newVolume + ' m³/hr';
        volumeElement.dataset.currentValue = newVolume;
    }
}

// Update SA Condition & Volume
function updateSACondition() {
    const saPanel = document.querySelector('.sa-panel');
    if (!saPanel) return;
    
    const tempElement = saPanel.querySelectorAll('.data-value')[0];
    const humidityElement = saPanel.querySelectorAll('.data-value')[1];
    const volumeElement = saPanel.querySelectorAll('.data-value')[2];
    
    // Supply temperature: 22-24°C
    const newTemp = randomInRange(22, 24);
    updateValue(tempElement, newTemp, ' °C');
    
    // Humidity: 55-62%
    const newHumidity = randomInRange(55, 62);
    updateValue(humidityElement, newHumidity, ' %');
    
    // Volume: 2700-2850 m³/hr
    const newVolume = Math.round(randomInRange(2700, 2850));
    if (volumeElement) {
        volumeElement.textContent = newVolume + ' m³/hr';
        volumeElement.dataset.currentValue = newVolume;
    }
}

// Update Ceiling Pipe Temperature
function updateCeilingPipe() {
    const ceilingPipe = document.querySelector('.ceiling-pipe .data-value-large');
    if (!ceilingPipe) return;
    
    // Ceiling pipe: 27-30°C
    const newTemp = randomInRange(27, 30);
    updateValue(ceilingPipe, newTemp, ' °C');
}

// Update Zone Data
function updateZoneData(zoneNumber) {
    const zoneOverlay = document.querySelector(`.zone-${zoneNumber}`);
    if (!zoneOverlay) return;
    
    const tempElement = zoneOverlay.querySelector(`.zone-${zoneNumber}-top .zone-data-value`);
    const pmvElement = zoneOverlay.querySelector(`.zone-${zoneNumber}-bottom .zone-data-value`);
    
    // Panel Surface Temperature: 26-29°C (slight variation per zone)
    const baseTemp = 27 + (zoneNumber - 1) * 0.3;
    const newTemp = randomInRange(baseTemp - 1, baseTemp + 1.5);
    if (tempElement) {
        updateValue(tempElement, newTemp, ' °C', 1);
    }
    
    // PMV: 0.5-0.9
    const newPMV = randomInRange(0.5, 0.9);
    if (pmvElement) {
        updateValue(pmvElement, newPMV, '', 1);
    }
}

// Update Window Temperature
function updateWindowTemp() {
    const windowTemp = document.querySelector('.window-temp .temp-value');
    if (!windowTemp) return;
    
    // Window temp: 26-29°C
    const newTemp = randomInRange(26, 29);
    updateValue(windowTemp, newTemp, ' °C');
}

// Update Wall Temperature
function updateWallTemp() {
    const wallTemp = document.querySelector('.wall-temp .temp-value');
    if (!wallTemp) return;
    
    // Wall temp: 26-28°C
    const newTemp = randomInRange(26, 28);
    updateValue(wallTemp, newTemp, ' °C');
}

// Update Room Condition
function updateRoomCondition() {
    const roomCondition = document.querySelector('.room-condition');
    if (!roomCondition) return;
    
    const tempElement = roomCondition.querySelectorAll('.room-value')[0];
    const humidityElement = roomCondition.querySelectorAll('.room-value')[1];
    const co2Element = roomCondition.querySelectorAll('.room-value')[2];
    
    // Room temperature: 26-28°C
    const newTemp = randomInRange(26, 28);
    if (tempElement) {
        updateValue(tempElement, newTemp, ' °C');
    }
    
    // Humidity: 40-48%
    const newHumidity = randomInRange(40, 48);
    if (humidityElement) {
        updateValue(humidityElement, newHumidity, ' %');
    }
    
    // CO2: 850-950 ppm
    const newCO2 = Math.round(randomInRange(850, 950));
    if (co2Element) {
        const currentCO2 = parseInt(co2Element.dataset.currentValue || co2Element.textContent.replace(/[^\d]/g, ''));
        if (!isNaN(currentCO2)) {
            co2Element.textContent = newCO2 + ' ppm';
            co2Element.dataset.currentValue = newCO2;
            co2Element.classList.add('value-changing');
            setTimeout(() => co2Element.classList.remove('value-changing'), 600);
        } else {
            co2Element.textContent = newCO2 + ' ppm';
            co2Element.dataset.currentValue = newCO2;
        }
    }
}

// Update Floor Temperature
function updateFloorTemp() {
    const floorTemp = document.querySelector('.floor-temp .temp-value');
    if (!floorTemp) return;
    
    // Floor temp: 26-28°C
    const newTemp = randomInRange(26, 28);
    updateValue(floorTemp, newTemp, ' °C');
}

// Update Power Consumption
function updatePowerConsumption() {
    const powerTable = document.querySelector('.power-table tbody');
    if (!powerTable) return;
    
    const rows = powerTable.querySelectorAll('tr');
    
    rows.forEach((row, index) => {
        const cells = row.querySelectorAll('td');
        if (cells.length < 5) return;
        
        // Lighting: 0.00-0.50 kW
        const lighting = index === 0 ? randomInRange(0, 0.5) : randomInRange(0, 0.3);
        cells[1].textContent = lighting.toFixed(2) + ' kW';
        
        // Outlet Power: 0.00-0.30 kW
        const outlet = index === 0 ? randomInRange(0, 0.3) : randomInRange(0, 0.2);
        cells[2].textContent = outlet.toFixed(2) + ' kW';
        
        // A/C: 2.0-3.0 kW (Real) or 1.5-2.0 kW (Integrated)
        const ac = index === 0 ? randomInRange(2.0, 3.0) : randomInRange(1.5, 2.0);
        cells[3].textContent = ac.toFixed(2) + ' kW';
        
        // Total: sum + small variation
        const total = lighting + outlet + ac + randomInRange(0.5, 2.5);
        const unit = index === 0 ? ' /h' : ' /d';
        cells[4].textContent = total.toFixed(2) + ' kW' + unit;
    });
}

// Main update function
function updateAllValues() {
    updateOACondition();
    updateSACondition();
    updateCeilingPipe();
    updateZoneData(1);
    updateZoneData(2);
    updateZoneData(3);
    updateWindowTemp();
    updateWallTemp();
    updateRoomCondition();
    updateFloorTemp();
    updatePowerConsumption();
}

// Initialize values on page load
document.addEventListener('DOMContentLoaded', function() {
    // Initialize current values in dataset
    document.querySelectorAll('.data-value, .zone-data-value, .temp-value, .room-value, .data-value-large').forEach(el => {
        const text = el.textContent;
        const value = parseFloat(text.replace(/[^\d.-]/g, ''));
        if (!isNaN(value)) {
            el.dataset.currentValue = value;
        }
    });
    
    // Initial update after 1 second
    setTimeout(updateAllValues, 1000);
    
    // Update all values every 4 seconds
    setInterval(updateAllValues, 4000);
    
    // Meeting Room ON/OFF Button Toggle
    const btnOn = document.querySelector('.btn-on');
    const btnOff = document.querySelector('.btn-off');
    
    if (btnOn && btnOff) {
        btnOn.addEventListener('click', function() {
            btnOn.classList.add('active');
            btnOff.classList.remove('active');
        });
        
        btnOff.addEventListener('click', function() {
            btnOff.classList.add('active');
            btnOn.classList.remove('active');
        });
    }
    
    // Navigation button handlers
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            navButtons.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            
            // You can add navigation logic here
            console.log('Navigated to:', this.textContent);
        });
    });
    
    // Set DASHBOARD as active by default
    if (navButtons.length > 0) {
        navButtons[0].classList.add('active');
    }
});

// Handle background image load
window.addEventListener('load', function() {
    const bgImage = document.getElementById('bg-image');
    if (bgImage) {
        bgImage.onerror = function() {
            console.error('Background image bg1.jpeg not found. Please ensure the image file exists.');
            // Set a fallback background color
            document.querySelector('.background-image').style.backgroundColor = '#2d3748';
        };
    }
});