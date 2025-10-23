// script.js

document.addEventListener('DOMContentLoaded', () => {
    const ctx = document.getElementById('connectionsChart').getContext('2d');
    const connectionListElement = document.getElementById('connection-list');

    // --- Chart.js Configuration ---
    const connectionsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // Timestamps will go here
            datasets: [{
                label: '# of Connections',
                data: [], // Connection counts will go here
                backgroundColor: 'rgba(0, 255, 204, 0.2)',
                borderColor: 'rgba(0, 255, 204, 1)',
                borderWidth: 2,
                pointBackgroundColor: 'rgba(0, 255, 204, 1)',
                tension: 0.3 // Makes the line smooth
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#e0e0e0' }
                },
                x: {
                    ticks: { color: '#e0e0e0' }
                }
            },
            plugins: {
                legend: { labels: { color: '#e0e0e0' } }
            },
            maintainAspectRatio: false
        }
    });

    // --- Data Fetching and UI Update ---

    // Function to update the connection list UI
    function updateConnectionList(connections) {
        connectionListElement.innerHTML = ''; // Clear the list

        if (connections.length === 0) {
            connectionListElement.innerHTML = '<p>No active connections found...</p>';
            return;
        }
        
        // Group connections by application for a cleaner look
        const appConnections = {};
        connections.forEach(conn => {
            if (!appConnections[conn.app]) {
                appConnections[conn.app] = new Set(); // Use a Set to avoid duplicate locations
            }
            if (conn.city && conn.country) {
                appConnections[conn.app].add(`${conn.city}, ${conn.country}`);
            }
        });

        // Create and append HTML elements
        for (const app in appConnections) {
            const destinations = Array.from(appConnections[app]).join('; ');
            const item = document.createElement('div');
            item.className = 'connection-item';
            item.innerHTML = `
                <span class="app-name">${app}</span>
                <span class="destination">${destinations}</span>
            `;
            connectionListElement.appendChild(item);
        }
    }

    // Function to update the chart
    function updateChart(connectionCount) {
        const chart = connectionsChart.data;
        const now = new Date();
        const label = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

        // Add new data
        chart.labels.push(label);
        chart.datasets[0].data.push(connectionCount);
        
        // Keep the chart from getting too crowded (e.g., show last 20 data points)
        if (chart.labels.length > 20) {
            chart.labels.shift();
            chart.datasets[0].data.shift();
        }

        connectionsChart.update();
    }

    // Main function to fetch data from your Flask backend
    async function fetchData() {
        try {
            const response = await fetch('http://127.0.0.1:5000/api/network');
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            const connections = await response.json();
            
            // Update both UI components
            updateConnectionList(connections);
            updateChart(connections.length);

        } catch (error) {
            console.error("Failed to fetch network data:", error);
            connectionListElement.innerHTML = `<p style="color:red;">Error connecting to backend. Is it running?</p>`;
        }
    }

    // --- Start Polling ---
    // Fetch data immediately on load, then poll every 3 seconds
    fetchData();
    setInterval(fetchData, 3000); 
});