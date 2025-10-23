# app.py

from flask import Flask, jsonify
from flask_cors import CORS
import psutil
import requests
import os

app = Flask(__name__)
CORS(app)

# --- NEW: Paste your API token here ---
# It's better to use an environment variable, but for simplicity, you can paste it directly.
IPINFO_TOKEN = "9e150c6a44b0af" 

if IPINFO_TOKEN == "9e150c6a44b0af":
    print("WARNING: Please replace '9e150c6a44b0af' with your actual ipinfo.io API token in app.py")

geo_cache = {}

def get_geolocation(ip):
    if ip in geo_cache:
        return geo_cache[ip]

    try:
        if ip.startswith(('192.', '10.', '172.', '127.')):
             return {"city": "Local Network", "country": "N/A", "lat": None, "lon": None}

        # --- UPDATED: The URL now includes your API token ---
        url = f"https://ipinfo.io/{ip}?token={IPINFO_TOKEN}"
        response = requests.get(url)
        response.raise_for_status() 
        data = response.json()

        # --- NEW: Check if ipinfo.io returned an error in the JSON ---
        if 'error' in data:
            print(f"IPinfo API Error for IP {ip}: {data['error']['message']}")
            return {"city": "API Error", "country": None, "lat": None, "lon": None}

        lat, lon = None, None
        if 'loc' in data and data['loc']:
            lat_str, lon_str = data['loc'].split(',')
            lat, lon = float(lat_str), float(lon_str)
        
        result = {
            "city": data.get("city"),
            "country": data.get("country"),
            "lat": lat,
            "lon": lon
        }
        
        geo_cache[ip] = result
        return result

    # --- UPDATED: More specific error logging ---
    except requests.exceptions.HTTPError as http_err:
        print(f"HTTP error occurred for IP {ip}: {http_err} - Status Code: {http_err.response.status_code}")
    except Exception as e:
        print(f"An error occurred while getting geolocation for {ip}: {e}")
    
    # Return None values if any error occurs
    return {"city": "Error", "country": "Lookup Failed", "lat": None, "lon": None}


@app.route('/api/network')
def network_activity():
    connections = []
    for proc in psutil.process_iter(['pid', 'name']):
        try:
            for conn in proc.connections(kind='inet'):
                if conn.status == psutil.CONN_ESTABLISHED and hasattr(conn.raddr, 'ip'):
                    remote_ip = conn.raddr.ip
                    geo = get_geolocation(remote_ip)
                    
                    # Only add connections where we have some geographic data
                    if geo and geo['country']:
                        connections.append({
                            "app": proc.info['name'],
                            "pid": proc.info['pid'],
                            "local_ip": conn.laddr.ip if hasattr(conn.laddr, 'ip') else 'N/A',
                            "remote_ip": remote_ip,
                            "city": geo["city"],
                            "country": geo["country"],
                            "lat": geo["lat"],
                            "lon": geo["lon"]
                        })
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            continue
            
    return jsonify(connections)

if __name__ == '__main__':
    app.run(port=5000, threaded=True)