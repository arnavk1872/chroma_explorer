#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error

def main():
    try:
        folder_path = sys.argv[1]
        collection_name = sys.argv[2]
        
        client = get_client(folder_path)
        client.delete_collection(name=collection_name)
        
        result = {
            "success": True,
            "message": f"Collection '{collection_name}' deleted successfully"
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

