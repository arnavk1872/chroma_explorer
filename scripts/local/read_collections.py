#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error

def main():
    try:
        folder_path = sys.argv[1]
        client = get_client(folder_path)
        
        collections = client.list_collections()
        
        result = []
        for col in collections:
            try:
                count = col.count()
            except:
                count = 0
            
            dimension = None
            try:
                if count > 0:
                    sample = col.get(limit=1, include=["embeddings"])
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
            except:
                pass
            
            result.append({
                "id": str(col.id),
                "name": col.name,
                "metadata": col.metadata or {},
                "embeddingDimension": dimension,
                "itemCount": count
            })
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

