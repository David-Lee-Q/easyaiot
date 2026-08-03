#!/bin/bash

stop_port() {
    local PORT=$1
    local NAME=$2

    local PID=$(ss -tlnp | grep ":${PORT} " | sed -n 's/.*pid=\([0-9]*\).*/\1/p' | head -1)

    if [ -z "$PID" ]; then
        echo "[INFO] ${NAME} not running on port ${PORT}"
        return 0
    fi

    echo "[INFO] Stopping ${NAME} on port ${PORT} (PID: ${PID})..."

    kill $PID

    for i in $(seq 1 10); do
        sleep 1
        if ! ss -tlnp | grep -q ":${PORT} "; then
            echo "[INFO] ${NAME} stopped successfully"
            return 0
        fi
    done

    echo "[WARN] Force killing ${NAME} PID ${PID}..."
    kill -9 $PID 2>/dev/null
    sleep 1

    if ss -tlnp | grep -q ":${PORT} "; then
        echo "[ERROR] Failed to stop ${NAME} on port ${PORT}"
        return 1
    fi

    echo "[INFO] ${NAME} stopped"
    return 0
}

stop_port 8888 "Frontend"
stop_port 48080 "Mock API"
exit 0
