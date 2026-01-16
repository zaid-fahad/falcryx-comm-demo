import json
import logging
import paho.mqtt.client as mqtt
from datetime import datetime

# --- Configuration ---
BROKER = "localhost"
TOPIC_INPUT = "drone/mavlink/raw"
TOPIC_ALERTS = "drone/alerts"

# Thresholds
CRITICAL_VOLTAGE = 21.0

# Setup Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[logging.StreamHandler()] # Add FileHandler if needed
)

def on_connect(client, userdata, flags, rc):
    logging.info(f"Watchdog Service Connected (RC: {rc})")
    # Subscribe immediately upon connection
    client.subscribe(TOPIC_INPUT)

def on_message(client, userdata, msg):
    """
    This function triggers ONLY when new data arrives.
    """
    try:
        # 1. Parse Data
        payload = json.loads(msg.payload.decode())
        voltage = payload.get("battery_voltage_v")

        if voltage is None:
            return

        # 2. Fail-Safe Logic
        if voltage < CRITICAL_VOLTAGE:
            trigger_failsafe(client, voltage)

    except json.JSONDecodeError:
        logging.warning("Received malformed JSON")
    except Exception as e:
        logging.error(f"Error processing message: {e}")

def trigger_failsafe(client, voltage):
    """
    Executes critical alert logic.
    """
    timestamp = datetime.now().isoformat()
    
    alert_msg = {
        "severity": "CRITICAL",
        "event": "LOW_BATTERY_FAILSAFE",
        "details": f"Voltage dropped to {voltage}V (Threshold: {CRITICAL_VOLTAGE}V)",
        "action_required": "LAND_IMMEDIATELY",
        "timestamp": timestamp
    }
    
    # Log locally
    logging.critical(f"FAILSAFE TRIGGERED: {voltage}V")
    
    # Publish Alert (Retain=False, QoS=1 for guaranteed delivery)
    client.publish(TOPIC_ALERTS, json.dumps(alert_msg), qos=1)

def main():
    client = mqtt.Client(client_id="Drone_Watchdog_Service")
    client.on_connect = on_connect
    client.on_message = on_message

    try:
        client.connect(BROKER, 1883, 60)
        # Blocking call that handles network traffic efficiently
        client.loop_forever()
    except KeyboardInterrupt:
        logging.info("Service stopping...")
        client.disconnect()
    except Exception as e:
        logging.critical(f"Service crashed: {e}")

if __name__ == "__main__":
    main()