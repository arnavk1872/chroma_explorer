#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
VENV_DIR="$PROJECT_DIR/venv"

echo "Setting up Python virtual environment for ChromaDB..."

if [ -d "$VENV_DIR" ]; then
    echo "Virtual environment already exists at $VENV_DIR"
    echo "Activating and upgrading packages..."
    source "$VENV_DIR/bin/activate"
    pip install --upgrade pip
    pip install chromadb
else
    echo "Creating virtual environment..."
    python3 -m venv "$VENV_DIR"
    
    echo "Activating virtual environment..."
    source "$VENV_DIR/bin/activate"
    
    echo "Upgrading pip..."
    pip install --upgrade pip
    
    echo "Installing ChromaDB..."
    pip install chromadb
    
    echo ""
    echo "✅ Virtual environment set up successfully!"
    echo ""
    echo "To activate it manually:"
    echo "  source venv/bin/activate"
    echo ""
    echo "To start ChromaDB:"
    echo "  ./scripts/start-chroma.sh"
fi


