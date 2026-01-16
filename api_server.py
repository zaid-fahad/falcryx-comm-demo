import json
import contextlib
import paho.mqtt.client as mqtt
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# --- Global State (In-Memory Database) ---
current_state = {
    "telemetry": {"altitude_m": 0, "airspeed_ms": 0, "battery_voltage_v": 0},
    "alert": None
}

# --- MQTT Setup ---
def on_message(client, userdata, msg):
    payload = json.loads(msg.payload.decode())
    
    if msg.topic == "drone/mavlink/raw":
        current_state["telemetry"] = payload
        # Auto-clear alerts if voltage recovers (optional logic)
        if payload.get("battery_voltage_v", 0) > 21.0:
            current_state["alert"] = None
            
    elif msg.topic == "drone/alerts":
        current_state["alert"] = payload

@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    # Start MQTT on Startup
    client = mqtt.Client()
    client.on_message = on_message
    client.connect("localhost", 1883, 60)
    client.subscribe([("drone/mavlink/raw", 0), ("drone/alerts", 0)])
    client.loop_start()
    
    yield
    
    # Clean up on Shutdown
    client.loop_stop()

# --- API Setup ---
app = FastAPI(lifespan=lifespan)

# Allow React to access this API (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, set this to your React URL
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/data")
def get_drone_data():
    return current_state

# Run with: uvicorn api_server:app --host 0.0.0.0 --port 8000