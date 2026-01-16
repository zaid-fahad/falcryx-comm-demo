#!/bin/bash

# ==========================================
#   FalcryX DEMO SYSTEM INSTALLER (v2.0)
# ==========================================

# Stop execution if any command fails
set -e

# --- Configuration & Colors ---
PROJECT_DIR=$(pwd)
CURRENT_USER=$(whoami)
VENV_DIR="$PROJECT_DIR/venv"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}Starting Installation...${NC}"
echo -e "Project Directory: ${GREEN}$PROJECT_DIR${NC}"
echo -e "User:              ${GREEN}$CURRENT_USER${NC}"
echo ""

# Check: Ensure script is NOT run as root (it uses sudo internally)
if [ "$EUID" -eq 0 ]; then
  echo -e "${RED}Error: Please do not run this script as root (sudo).${NC}"
  echo "Run it as your normal user: ./install.sh"
  exit 1
fi

# ------------------------------------------
# 1. Install System Dependencies & Mosquitto
# ------------------------------------------
echo -e "${BLUE}[1/5] Installing System Dependencies...${NC}"
sudo apt-get update -qq
sudo apt-get install -y mosquitto mosquitto-clients python3-venv python3-pip

# Explicitly enable and start Mosquitto Broker
echo "    - Configuring MQTT Broker..."
sudo systemctl enable mosquitto
sudo systemctl restart mosquitto

# ------------------------------------------
# 2. Setup Python Virtual Environment
# ------------------------------------------
echo -e "${BLUE}[2/5] Setting up Virtual Environment...${NC}"
if [ ! -d "$VENV_DIR" ]; then
    python3 -m venv "$VENV_DIR"
    echo "    - Created venv."
else
    echo "    - Using existing venv."
fi

echo "    - Installing Python libraries (FastAPI, MQTT)..."
"$VENV_DIR/bin/pip" install --upgrade pip -q
"$VENV_DIR/bin/pip" install paho-mqtt fastapi uvicorn -q

# ------------------------------------------
# 3. Configure Service Files from Templates
# ------------------------------------------
echo -e "${BLUE}[3/5] Configuring Service Templates...${NC}"

configure_service() {
    TEMPLATE=$1
    GENERATED="$1.generated"
    
    if [ ! -f "$TEMPLATE" ]; then
        echo -e "${RED}Error: Template $TEMPLATE not found in this folder!${NC}"
        exit 1
    fi

    # Create a fresh copy
    cp "$TEMPLATE" "$GENERATED"
    
    # Replace placeholders ({{PROJECT_DIR}} and {{USER}})
    # We use | as delimiter to handle forward slashes in paths safely
    sed -i "s|{{PROJECT_DIR}}|$PROJECT_DIR|g" "$GENERATED"
    sed -i "s|{{USER}}|$CURRENT_USER|g" "$GENERATED"
    echo "    - Configured $GENERATED"
}

configure_service "drone-watchdog.service"
configure_service "drone-api.service"

# ------------------------------------------
# 4. Register & Start Systemd Services
# ------------------------------------------
echo -e "${BLUE}[4/5] Registering with Systemd...${NC}"

enable_service() {
    SERVICE_NAME=$1
    GENERATED_FILE="$PROJECT_DIR/$SERVICE_NAME.generated"
    SYSTEMD_PATH="/etc/systemd/system/$SERVICE_NAME"

    # Clean up old symlinks or files
    if [ -L "$SYSTEMD_PATH" ] || [ -f "$SYSTEMD_PATH" ]; then
        sudo rm "$SYSTEMD_PATH"
    fi

    # Create Symlink
    sudo ln -s "$GENERATED_FILE" "$SYSTEMD_PATH"

    # Enable and Start
    sudo systemctl enable $SERVICE_NAME > /dev/null 2>&1
    sudo systemctl restart $SERVICE_NAME
    
    # Check status
    if systemctl is-active --quiet $SERVICE_NAME; then
        echo -e "    - $SERVICE_NAME: ${GREEN}ACTIVE${NC}"
    else
        echo -e "    - $SERVICE_NAME: ${RED}FAILED (Check logs)${NC}"
    fi
}

enable_service "drone-watchdog.service"
enable_service "drone-api.service"

# Reload Daemon to apply changes
sudo systemctl daemon-reload

# ------------------------------------------
# 5. Summary
# ------------------------------------------
echo ""
echo -e "${GREEN}--- INSTALLATION COMPLETE ---${NC}"
echo "1. MQTT Broker:     Running (Port 1883)"
echo "2. Watchdog Service: Running (Background)"
echo "3. API Server:       Running (http://localhost:8000/data)"
echo ""
echo "To view logs:"
echo "  journalctl -u drone-watchdog -f"
echo "  journalctl -u drone-api -f"
echo ""