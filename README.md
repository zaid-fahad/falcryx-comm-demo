

# 🚁 Drone Telemetry & Fail-Safe Monitor

A modular "Mission Control" dashboard for monitoring live drone telemetry. It visualizes MAVLink data in real-time and triggers critical alerts (MQTT) if battery voltage drops below safe levels.

## 🏗 Architecture

The system uses a **decoupled microservices** pattern.

```text

                                ( Alert Pub )
                                     |
                                     v
[ Simulator ] ---> ( MQTT Broker ) <----> [ Watchdog Service ]
                           ^
                           | (Sub)
                           v
                    [ API Bridge ] <----( HTTP Poll )----> [ React Dashboard ]

```

| Component | Tech | Responsibility |
| --- | --- | --- |
| **Simulator** | Python | Generates mock flight data (Voltage, Alt, Speed). |
| **Broker** | Mosquitto | Central message bus. |
| **Watchdog** | Python | Silent daemon. Triggers alerts if Voltage < 21.0V. |
| **API Bridge** | FastAPI | Exposes MQTT state to the frontend via JSON. |
| **Dashboard** | React | Modern UI for telemetry & alerts. |

---

## 🚀 Quick Start

### 1. Install Backend (System Services)

This script sets up the Python environment, installs Mosquitto, and registers the system daemons (`drone-watchdog` & `drone-api`).

```bash
git clone https://github.com/yourusername/drone-monitor.git
cd drone-monitor

chmod +x install.sh
./install.sh

```

### 2. Install Frontend (Dashboard)

Navigate to the dashboard folder and install dependencies.

```bash
cd frontend
npm install
npm run dev

```

*Open the link shown (e.g., `http://localhost:5173`).*

### 3. Start Simulation

The services run automatically, but you need to feed them data. Run the simulator in a new terminal:

```bash
# Must use the project's venv python
./venv/bin/python drone_sim.py

```

---

## ⚠️ Testing the Fail-Safe

1. Open the **Dashboard** in your browser.
2. Observe the **Battery Voltage** gauge.
3. **Wait:** The simulator naturally drains voltage over time.
4. **Critical Event:** Once voltage hits **< 21.0V**:
* **Backend:** Logs a generic critical error to `journalctl`.
* **Frontend:** Flashes a red **"CRITICAL FAILURE"** banner.



---

## 📂 Project Structure

```text
~/FalcryX/
├── venv/                   # Python Virtual Env (Auto-created)
├── frontend/        # React Source Code
├── drone_sim.py            # Telemetry Generator
├── drone_watchdog.py       # Safety Logic Daemon
├── api_server.py           # HTTP Bridge Daemon
├── install.sh              # Auto-installer
└── *.service               # Systemd Templates

```

---

## 🔧 Troubleshooting


| Issue | Solution |
| --- | --- |
| **"Connection Lost"** | Check API service: `sudo systemctl status drone-api` |
| **No Alerts** | Check Broker: `sudo systemctl status mosquitto` |
| **Permission Denied** | Run `./install.sh` as a normal user, **not** root. |
| **View Logs** | `journalctl -u drone-watchdog -f` |



# falcryx-comm-demo
