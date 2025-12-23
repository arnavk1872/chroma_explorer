#!/usr/bin/env python3
import sys
import os
import json
from pathlib import Path
import chromadb
from chromadb.config import Settings

def expand_path(path_str: str) -> str:
    if path_str.startswith("~"):
        return os.path.expanduser(path_str)
    return os.path.abspath(path_str)

def get_client(folder_path: str):
    expanded_path = expand_path(folder_path)
    if not os.path.exists(expanded_path):
        raise ValueError(f"Folder does not exist: {expanded_path}")
    
    if not os.path.isdir(expanded_path):
        raise ValueError(f"Path is not a directory: {expanded_path}")
    
    client = chromadb.PersistentClient(
        path=expanded_path,
        settings=Settings(
            anonymized_telemetry=False,
            allow_reset=True,
        )
    )
    
    return client

def handle_error(error: Exception):
    return {
        "error": True,
        "message": str(error),
        "type": type(error).__name__
    }

