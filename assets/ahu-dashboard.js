// AHU Dashboard JavaScript
// This file contains placeholder functions for future API integration

class AHUDashboard {
    constructor() {
        this.initializeEventListeners();
        this.startClock();
    }

    // Initialize event listeners for controls
    initializeEventListeners() {
        // AHU Control Buttons
        const btnAuto = document.querySelector('.btn-auto');
        const btnOn = document.querySelector('.btn-on');
        const btnOff = document.querySelector('.btn-off');

        if (btnAuto) {
            btnAuto.addEventListener('click', () => this.handleAHUControl('auto'));
        }
        if (btnOn) {
            btnOn.addEventListener('click', () => this.handleAHUControl('on'));
        }
        if (btnOff) {
            btnOff.addEventListener('click', () => this.handleAHUControl('off'));
        }

        // Navigation Buttons
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleNavigation(e.target));
        });
    }

    // Handle AHU control button clicks
    handleAHUControl(mode) {
        console.log(`AHU Control: ${mode}`);
        
        // Remove active class from all buttons
        document.querySelectorAll('.btn-control').forEach(btn => {
            btn.classList.remove('active');
        });

        // Add active class to clicked button
        const activeBtn = document.querySelector(`.btn-${mode}`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        // TODO: Implement API call to control AHU
        // this.sendAHUCommand(mode);
    }

    // Handle navigation button clicks
    handleNavigation(button) {
        console.log(`Navigation: ${button.textContent}`);
        
        // Remove active class from all nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Add active class to clicked button
        button.classList.add('active');

        // TODO: Implement page navigation
        // const page = button.textContent.toLowerCase().replace(/\s+/g, '-');
        // window.location.href = `${page}.html`;
    }

    // Update date and time display
    startClock() {
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);
    }

    updateClock() {
        const datetimeElement = document.getElementById('datetime');
        if (datetimeElement) {
            const now = new Date();
            const options = {
                day: '2-digit',
                month: 'short',
                year: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            };
            const formattedDate = now.toLocaleString('en-GB', options).replace(',', '');
            datetimeElement.textContent = formattedDate + ' ICT';
        }
    }

    // Placeholder function for fetching AHU data
    fetchAHUData() {
        // TODO: Implement API call to fetch AHU data
        // Example structure:
        /*
        fetch('/api/ahu/data')
            .then(response => response.json())
            .then(data => {
                this.updateDashboard(data);
            })
            .catch(error => {
                console.error('Error fetching AHU data:', error);
            });
        */
        console.log('fetchAHUData() - To be implemented');
    }

    // Placeholder function for updating dashboard with real data
    updateDashboard(data) {
        // TODO: Implement dashboard update logic
        // Example: Update temperature values, humidity, flow rates, etc.
        /*
        if (data.dewPoint) {
            const dewPointElement = document.querySelector('.dew-point-box .box-value');
            if (dewPointElement) {
                dewPointElement.textContent = `${data.dewPoint} °C`;
            }
        }
        */
        console.log('updateDashboard() - To be implemented', data);
    }

    // Placeholder function for sending AHU commands
    sendAHUCommand(command) {
        // TODO: Implement API call to send commands to AHU
        /*
        fetch('/api/ahu/command', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ command: command })
        })
            .then(response => response.json())
            .then(data => {
                console.log('Command sent successfully:', data);
            })
            .catch(error => {
                console.error('Error sending command:', error);
            });
        */
        console.log('sendAHUCommand() - To be implemented', command);
    }

    // Placeholder function for real-time data updates
    startRealTimeUpdates() {
        // TODO: Implement WebSocket or polling for real-time updates
        /*
        setInterval(() => {
            this.fetchAHUData();
        }, 5000); // Update every 5 seconds
        */
        console.log('startRealTimeUpdates() - To be implemented');
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const dashboard = new AHUDashboard();
    console.log('AHU Dashboard initialized');
    
    // Uncomment to start real-time updates
    // dashboard.startRealTimeUpdates();
});

// Export for use in other modules if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AHUDashboard;
}
