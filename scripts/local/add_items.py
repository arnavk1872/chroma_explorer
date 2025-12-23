#!/usr/bin/env python3
import sys
import json
from utils import get_client, handle_error


def normalize_metadata(meta):
    if not isinstance(meta, dict):
        return {}
    
    normalized = {}
    for k, v in meta.items():
        # skip non-stringable keys
        if k is None:
            continue
        
        # Primitive values pass through; complex values are stringified to stabilize schema
        if isinstance(v, (str, int, float, bool)):
            normalized[k] = v
        elif v is None:
            continue
        else:
            try:
                normalized[k] = json.dumps(v, ensure_ascii=False)
            except Exception:
                normalized[k] = str(v)
    
    return normalized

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
        documents = input_data.get("documents", [])
        metadatas = input_data.get("metadatas", [])
        embeddings = input_data.get("embeddings", [])
        
        if not ids:
            raise ValueError("IDs are required")
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        batch_size = 1
        total_inserted = 0
        import time
        
        for i in range(0, len(ids), batch_size):
            batch_ids = ids[i:i + batch_size]
            batch_docs = documents[i:i + batch_size] if documents else None
            batch_metas = metadatas[i:i + batch_size] if metadatas else None
            batch_embs = embeddings[i:i + batch_size] if embeddings else None
            
            add_data = {"ids": batch_ids}
            
            if batch_docs:
                add_data["documents"] = batch_docs
            
            processed_metadatas = []
            if batch_metas:
                for meta in batch_metas:
                    cleaned = normalize_metadata(meta) if meta else {}
                    if cleaned:
                        processed_metadatas.append(cleaned)
                    else:
                        processed_metadatas.append({"source": "upload"})
            else:
                processed_metadatas = [{"source": "upload"}] * len(batch_ids)
            
            add_data["metadatas"] = processed_metadatas
            
            if batch_embs:
                add_data["embeddings"] = batch_embs
            
            max_retries = 3
            retry_count = 0
            success = False
            
            while retry_count < max_retries and not success:
                try:
                    collection.add(**add_data)
                    total_inserted += len(batch_ids)
                    success = True
                    if i + batch_size < len(ids):
                        time.sleep(0.2)
                except Exception as e:
                    retry_count += 1
                    if retry_count >= max_retries:
                        raise Exception(f"Failed to add batch starting at index {i} after {max_retries} retries: {str(e)}")
                    time.sleep(0.5 * retry_count)
        
        result = {
            "success": True,
            "inserted": total_inserted
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

