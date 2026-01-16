import time
import json
import random
import paho.mqtt.client as mqtt

# --- Config ---
BROKER = "localhost"
TOPIC_DATA = "drone/mavlink/raw"

def generate_telemetry(voltage):
    """Generates a mock JSON packet."""
    return {
        "timestamp": time.time(),
        "altitude_m": round(random.uniform(100.0, 105.0), 2),
        "airspeed_ms": round(random.uniform(12.0, 15.0), 2),
        "battery_voltage_v": round(voltage, 2)
    }

def main():
    client = mqtt.Client(client_id="Drone_Simulator")
    
    try:
        client.connect(BROKER, 1883, 60)
        print(f"Simulator connected to {BROKER}")
    except Exception as e:
        print(f"Connection failed: {e}")
        return

    # Simulation State
    voltage = 24.0 

    try:
        while True:
            # Physics Logic: Drain battery
            voltage -= 0.05
            if voltage < 19.0: voltage = 25.2 # Reset loop

            # Create Payload
            payload = generate_telemetry(voltage)
            
            # Publish to Broker
            client.publish(TOPIC_DATA, json.dumps(payload))
            
            # Rate: 10Hz (Standard telemetry rate)
            time.sleep(0.1)
            
    except KeyboardInterrupt:
        client.disconnect()
        print("Simulator Stopped")

if __name__ == "__main__":
    main()