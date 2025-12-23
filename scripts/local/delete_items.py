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
        ids = input_data.get("ids", [])
        
        if not ids:
            raise ValueError("IDs are required")
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        collection.delete(ids=ids)
        
        result = {
            "success": True,
            "deleted": len(ids)
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

