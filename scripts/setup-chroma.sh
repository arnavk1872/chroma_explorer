#!/bin/bash

echo "Setting up local ChromaDB server..."

if command -v docker &> /dev/null; then
    echo "Docker found. Starting ChromaDB with Docker Compose..."
    docker-compose up -d
    echo ""
    echo "ChromaDB server is starting..."
    echo "It will be available at http://localhost:8000"
    echo ""
    echo "To check status: docker-compose ps"
    echo "To view logs: docker-compose logs -f chroma"
    echo "To stop: docker-compose down"
else
    echo "Docker not found. Installing ChromaDB via pip..."
    
    if command -v python3 &> /dev/null; then
        pip3 install chromadb
        echo ""
        echo "Starting ChromaDB server..."
        chroma run --host localhost --port 8000
    else
        echo "Error: Neither Docker nor Python3 found."
        echo "Please install Docker (recommended) or Python3 to run ChromaDB."
        exit 1
    fi
fi


