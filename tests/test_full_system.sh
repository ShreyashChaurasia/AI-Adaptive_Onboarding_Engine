#!/bin/bash
# AI-Adaptive Onboarding Engine — Full System Verification Script
# This script simulates a fresh setup and verifies all components.

set -e

echo "=== AI-Adaptive Onboarding Engine Full System Test ==="

# 1. Environment Setup
echo "[1/7] Setting up environment..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt > /dev/null

# 2. O*NET Data Integration
echo "[2/7] Rebuilding O*NET skills database..."
python scripts/build_onet_skills.py

# 3. Unit Testing
echo "[3/7] Running unit tests..."
pytest tests/ -v --maxfail=3

# 4. Backend Health Check
echo "[4/7] Verifying backend health..."
# Start backend in background
uvicorn app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
sleep 5

HEALTH=$(curl -s http://localhost:8000/health)
if [[ "$HEALTH" == *"ok"* ]]; then
    echo "  Backend is healthy!"
else
    echo "  Backend health check failed: $HEALTH"
    kill $BACKEND_PID
    exit 1
fi

# 5. API Pipeline Test (Mock LLM)
echo "[5/7] Testing full API pipeline (Learning Path)..."
RESPONSE=$(curl -s -X POST http://localhost:8000/api/learning-path \
  -F "resume=@data/sample_resume.txt" \
  -F "jd=@data/sample_jd.txt")

if [[ "$RESPONSE" == *"learning_path"* ]] || [[ "$RESPONSE" == *"candidate_name"* ]]; then
    echo "  API pipeline is functional!"
else
    echo "  API pipeline test failed!"
    echo "  Response: $RESPONSE"
    kill $BACKEND_PID
    exit 1
fi

kill $BACKEND_PID
echo "  Backend stopped."

# 6. Docker Build Verification
echo "[6/7] Verifying Docker configuration..."
if command -v docker-compose &> /dev/null; then
    echo "  Checking docker-compose.yml syntax..."
    docker-compose config > /dev/null
    echo "  Docker Compose configuration is valid."
else
    echo "  docker-compose not found, skipping build test."
fi

# 7. Documentation Check
echo "[7/7] Verifying documentation..."
FILES=("data/onet/skills.csv" "data/onet/README.md" "docs/data_sources.md")
for FILE in "${FILES[@]}"; do
    if [ -f "$FILE" ]; then
        echo "  Found $FILE"
    else
        echo "  Missing $FILE"
        exit 1
    fi
done

echo "=== System Verification COMPLETE (All PASSED) ==="
