#!/usr/bin/env python3
"""
Script to create test data in ChromaDB for testing the GUI.
Run this after starting the ChromaDB server.
"""

import sys
import os

# Try to activate venv if it exists
script_dir = os.path.dirname(os.path.abspath(__file__))
project_dir = os.path.dirname(script_dir)
venv_path = os.path.join(project_dir, "venv")
if os.path.exists(venv_path):
    venv_python = os.path.join(venv_path, "bin", "python")
    if os.path.exists(venv_python):
        # We're already running, but this helps if called directly
        pass

import chromadb
from chromadb.config import Settings

# Get port from command line or default to 8000
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

print(f"Connecting to ChromaDB on localhost:{port}...")

# Connect to local ChromaDB server
client = chromadb.HttpClient(host="localhost", port=port)

# Create a test collection
collection = client.get_or_create_collection(
    name="test-collection",
    metadata={"description": "Test collection for Chroma Explorer"}
)

# Add some sample documents
documents = [
    "The quick brown fox jumps over the lazy dog",
    "Python is a popular programming language",
    "Machine learning is transforming industries",
    "Vector databases enable semantic search",
    "ChromaDB is an open-source vector database",
    "Next.js is a React framework for production",
    "TypeScript adds type safety to JavaScript",
    "Tailwind CSS is a utility-first CSS framework",
]

ids = [f"doc-{i}" for i in range(len(documents))]

# Add documents to collection
collection.add(
    documents=documents,
    ids=ids,
    metadatas=[
        {"category": "animals", "index": i}
        if i < 1
        else {"category": "programming", "index": i}
        if i < 3
        else {"category": "tech", "index": i}
        for i in range(len(documents))
    ],
)

print(f"✅ Created collection 'test-collection' with {len(documents)} documents")
print(f"Collection ID: {collection.id}")

# Create another collection with more data
collection2 = client.get_or_create_collection(
    name="sample-embeddings",
    metadata={"description": "Sample collection with embeddings"}
)

documents2 = [
    "Artificial intelligence and machine learning",
    "Deep learning neural networks",
    "Natural language processing",
    "Computer vision applications",
    "Reinforcement learning algorithms",
]

collection2.add(
    documents=documents2,
    ids=[f"emb-{i}" for i in range(len(documents2))],
    metadatas=[
        {"topic": "AI", "year": 2023, "type": "research"}
        for _ in range(len(documents2))
    ],
)

print(f"✅ Created collection 'sample-embeddings' with {len(documents2)} documents")
print(f"Collection ID: {collection2.id}")

print("\n🎉 Test data created successfully!")
print("\nYou can now:")
print("1. Open http://localhost:3000 in your browser")
print("2. Connect to http://localhost:8000")
print("3. Explore the test collections")

