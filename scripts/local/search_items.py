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
        vector = input_data.get("vector")
        query_text = input_data.get("queryText")
        top_k = input_data.get("topK", 10)
        
        if not vector and not query_text:
            raise ValueError("Either vector or queryText must be provided")
        
        client = get_client(folder_path)
        collection = client.get_collection(name=collection_name)
        
        if vector:
            query_embeddings = [vector]
            query_texts = None
        else:
            query_texts = [query_text]
            query_embeddings = None
        
        results = collection.query(
            query_embeddings=query_embeddings,
            query_texts=query_texts,
            n_results=top_k,
            include=["documents", "metadatas", "distances"]
        )
        
        search_results = []
        ids = results.get("ids", [])[0] if results.get("ids") else []
        documents = results.get("documents", [])[0] if results.get("documents") else []
        metadatas = results.get("metadatas", [])[0] if results.get("metadatas") else []
        distances = results.get("distances", [])[0] if results.get("distances") else []
        
        for i in range(len(ids)):
            search_results.append({
                "id": ids[i],
                "document": documents[i] if i < len(documents) else None,
                "metadata": metadatas[i] if i < len(metadatas) else None,
                "distance": distances[i] if i < len(distances) else None,
                "score": 1 / (1 + distances[i]) if i < len(distances) and distances[i] is not None else None
            })
        
        result = {
            "results": search_results,
            "queryVector": vector,
            "queryText": query_text
        }
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps(handle_error(e)))
        sys.exit(1)

if __name__ == "__main__":
    main()

