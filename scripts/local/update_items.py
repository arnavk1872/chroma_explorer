#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error

def main():
    try:
        folder_path = sys.argv[1]
        collection_name = sys.argv[2]
        
        if len(sys.argv) > 3:
            with open(sys.argv[3], 'r') as f:
                input_data = json.load(f)
        else:
            input_data = json.loads(sys.stdin.read())
        id = input_data.get("id")
        document = input_data.get("document")
        metadata = input_data.get("metadata")
        embedding = input_data.get("embedding")
        
        if not id:
            raise ValueError("Item ID is required")
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        upsert_data = {"ids": [id]}
        if document is not None:
            upsert_data["documents"] = [document]
        if metadata is not None:
            upsert_data["metadatas"] = [metadata]
        if embedding is not None:
            upsert_data["embeddings"] = [embedding]
        
        collection.upsert(**upsert_data)
        
        result = {
            "success": True
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

