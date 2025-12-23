#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error

def main():
    try:
        folder_path = sys.argv[1]
        
        if len(sys.argv) > 2:
            with open(sys.argv[2], 'r') as f:
                input_data = json.load(f)
        else:
            input_data = json.loads(sys.stdin.read())
        name = input_data.get("name")
        metadata = input_data.get("metadata", {})
        dimension = input_data.get("embeddingDimension")
        
        if not name:
            raise ValueError("Collection name is required")
        
        client = get_client(folder_path)
        
        collection = client.create_collection(
            name=name,
            metadata=metadata if metadata else None
        )
        
        result = {
            "id": str(collection.id),
            "name": collection.name,
            "metadata": collection.metadata or {},
            "embeddingDimension": dimension,
            "itemCount": 0
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

