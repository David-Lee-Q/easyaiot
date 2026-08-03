#!/bin/bash
set -e

FRONTEND_PORT=8888
MOCK_PORT=48080
WORKDIR="$(cd "$(dirname "$0")" && pwd)"
LOGDIR="${WORKDIR}/logs"

if ss -tlnp | grep -q ":${FRONTEND_PORT} "; then
    echo "[INFO] Frontend already running on port ${FRONTEND_PORT}"
    exit 0
fi

cd "$WORKDIR"

echo "[INFO] Cleaning build cache..."
rm -rf node_modules/.vite node_modules/.cache

mkdir -p "$LOGDIR"

if ss -tlnp | grep -q ":${MOCK_PORT} "; then
    echo "[INFO] Mock API already running on port ${MOCK_PORT}"
else
    echo "[INFO] Starting mock API server..."
    nohup node mock-server.mjs > "${LOGDIR}/mock-api.log" 2>&1 &
    echo "[INFO] Mock API spawned (PID: $!)"
    for i in $(seq 1 15); do
        sleep 1
        if ss -tlnp | grep -q ":${MOCK_PORT} "; then
            echo "[INFO] Mock API started on port ${MOCK_PORT}"
            break
        fi
    done
    if ! ss -tlnp | grep -q ":${MOCK_PORT} "; then
        echo "[ERROR] Mock API failed to start"
        exit 1
    fi
fi

echo "[INFO] Starting frontend server..."
export NODE_ENV=development
nohup pnpm dev > "${LOGDIR}/web.log" 2>&1 &
echo "[INFO] Frontend spawned (PID: $!)"

MAX_WAIT=60
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    sleep 2
    WAITED=$((WAITED + 2))
    if ss -tlnp | grep -q ":${FRONTEND_PORT} "; then
        echo "[INFO] Frontend started successfully on port ${FRONTEND_PORT}"
        break
    fi
done

if ! ss -tlnp | grep -q ":${FRONTEND_PORT} "; then
    echo "[ERROR] Frontend failed to start within ${MAX_WAIT}s"
    exit 1
fi

# 等待路由页面预热完成（编译所有页面模块，消除菜单切换的按需编译延迟）
WARM_TIMEOUT=180
WARM_WAITED=0
while [ $WARM_WAITED -lt $WARM_TIMEOUT ]; do
    sleep 3
    WARM_WAITED=$((WARM_WAITED + 3))
    if grep -q "\[warmup\] pre-compiled" "${LOGDIR}/web.log"; then
        echo "[INFO] Route modules pre-compiled (${WARM_WAITED}s), menu switching is fast"
        exit 0
    fi
done
echo "[WARN] Warmup not finished within ${WARM_TIMEOUT}s, server still usable"
exit 0
