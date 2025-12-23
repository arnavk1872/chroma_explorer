#!/bin/bash

PORT=${1:-8000}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
VENV_DIR="$PROJECT_DIR/venv"

echo "Starting ChromaDB server on port $PORT..."

# Check if port is in use
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "⚠️  Port $PORT is already in use!"
    echo "   Either stop the service using that port, or use a different port:"
    echo "   ./scripts/start-chroma.sh 8001"
    exit 1
fi

# Activate venv if it exists
if [ -d "$VENV_DIR" ]; then
    source "$VENV_DIR/bin/activate"
    echo "Using virtual environment: $VENV_DIR"
fi

# Try to find chroma command or use python module
if command -v chroma &> /dev/null; then
    echo "Using chroma command..."
    chroma run --host localhost --port $PORT
elif python3 -c "import chromadb" 2>/dev/null; then
    echo "Using Python module..."
    python3 -m chromadb.cli.cli run --host localhost --port $PORT
else
    echo "❌ ChromaDB not found."
    echo ""
    echo "Set up virtual environment first:"
    echo "  python3 -m venv venv"
    echo "  source venv/bin/activate"
    echo "  pip install chromadb"
    exit 1
fi

