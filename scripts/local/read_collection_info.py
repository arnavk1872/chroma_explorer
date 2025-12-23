#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error

def main():
    try:
        folder_path = sys.argv[1]
        collection_name = sys.argv[2]
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        count = collection.count()
        
        dimension = None
        try:
            count = collection.count()
            if count > 0:
                sample = collection.get(limit=1, include=["embeddings"])
                embeddings = sample.get("embeddings")
                if embeddings is not None:
                    if hasattr(embeddings, 'shape'):
                        if len(embeddings.shape) >= 2:
                            dimension = embeddings.shape[1]
                        elif len(embeddings.shape) == 1 and len(embeddings) > 0:
                            dimension = len(embeddings[0]) if hasattr(embeddings[0], '__len__') else embeddings.shape[0]
                    elif isinstance(embeddings, list) and len(embeddings) > 0:
                        emb = embeddings[0]
                        if hasattr(emb, 'tolist'):
                            emb = emb.tolist()
                        elif hasattr(emb, '__len__'):
                            dimension = len(emb)
                        else:
                            dimension = len(list(emb))
        except Exception as e:
            pass
        
        result = {
            "id": str(collection.id),
            "name": collection.name,
            "metadata": collection.metadata or {},
            "itemCount": count,
            "embeddingDimension": dimension or 0
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

