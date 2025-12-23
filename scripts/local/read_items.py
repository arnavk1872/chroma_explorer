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
        page = input_data.get("page", 1)
        page_size = input_data.get("pageSize", 50)
        include_embeddings = input_data.get("includeEmbeddings", False)
        metadata_filter = input_data.get("metadata")
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        offset = (page - 1) * page_size
        
        include = ["documents", "metadatas"]
        if include_embeddings:
            include.append("embeddings")
        
        where = metadata_filter if metadata_filter else None
        
        results = collection.get(
            limit=page_size,
            offset=offset,
            include=include,
            where=where
        )
        
        items = []
        ids = results.get("ids", [])
        documents = results.get("documents", [])
        metadatas = results.get("metadatas", [])
        embeddings_raw = results.get("embeddings")
        
        embeddings = []
        if embeddings_raw is not None:
            if hasattr(embeddings_raw, 'shape'):
                for i in range(embeddings_raw.shape[0]):
                    emb = embeddings_raw[i]
                    if hasattr(emb, 'tolist'):
                        embeddings.append(emb.tolist())
                    else:
                        embeddings.append(list(emb))
            elif isinstance(embeddings_raw, list):
                embeddings = embeddings_raw
        
        for i in range(len(ids)):
            item = {
                "id": ids[i],
                "document": documents[i] if i < len(documents) else None,
                "metadata": metadatas[i] if i < len(metadatas) else None,
            }
            if include_embeddings and i < len(embeddings):
                item["embedding"] = embeddings[i]
            items.append(item)
        
        total_count = collection.count()
        if where:
            filtered_results = collection.get(where=where, limit=10000)
            total_count = len(filtered_results.get("ids", []))
        
        result = {
            "items": items,
            "page": page,
            "pageSize": page_size,
            "totalItems": total_count,
            "totalPages": (total_count + page_size - 1) // page_size
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

