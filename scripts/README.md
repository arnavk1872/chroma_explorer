# ChromaDB Setup Scripts

## Quick Start (Python - Recommended for macOS)

1. Install ChromaDB:
   ```bash
   pip3 install chromadb --user
   ```

2. Start ChromaDB server:
   ```bash
   ./scripts/start-chroma.sh
   ```
   
   Or if port 8000 is in use:
   ```bash
   ./scripts/start-chroma.sh 8001
   ```

3. Add test data (use the same port):
   ```bash
   python3 scripts/test-data.py 8000
   # Or if using port 8001:
   python3 scripts/test-data.py 8001
   ```

## Alternative: Docker

If you have Docker installed:

1. Start ChromaDB:
   ```bash
   docker-compose up -d
   ```

2. Check status:
   ```bash
   docker-compose ps
   ```

3. View logs:
   ```bash
   docker-compose logs -f chroma
   ```

4. Stop ChromaDB:
   ```bash
   docker-compose down
   ```

## What the Test Data Script Creates

- `test-collection` - A collection with 8 sample documents
- `sample-embeddings` - A collection with 5 documents and metadata

## Verify Installation

Test the ChromaDB server is running:

```bash
curl http://localhost:8000/api/v1/heartbeat
```

You should get a response like:
```json
{"nanosecond heartbeat": 1234567890}
```

## Troubleshooting

- **Port already in use**: Use a different port: `./scripts/start-chroma.sh 8001`
- **pip3 not found**: Use `python3 -m pip install chromadb --user`
- **Connection refused**: Make sure ChromaDB is running (check with `ps aux | grep chroma`)
- **Can't find chroma command**: Use `python3 -m chromadb.cli.cli run --host localhost --port 8000`
