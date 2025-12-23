# Quick Start Guide

## 1. Set Up ChromaDB (Python Virtual Environment)

**First time setup:**
```bash
./scripts/setup-venv.sh
```

This creates a virtual environment and installs ChromaDB with the correct architecture.

## 2. Start ChromaDB Server

```bash
./scripts/start-chroma.sh
```

Or if port 8000 is in use:
```bash
./scripts/start-chroma.sh 8001
```

The script automatically uses the virtual environment.

**Alternative: Docker**
```bash
npm run chroma:up
# or
docker-compose up -d
```

## 3. Add Test Data (Optional)

```bash
pip install chromadb
npm run chroma:test-data
```

This creates two test collections with sample documents.

## 4. Start the Next.js App

```bash
npm install
npm run dev
```

## 5. Connect in Browser

1. Open http://localhost:3000
2. You'll be redirected to `/connect`
3. The URL should already be `http://localhost:8000`
4. Click "Test Connection"
5. Once connected, you'll be redirected to the dashboard

## Troubleshooting

**Docker not running?**
- Start Docker Desktop
- Or use the Python method instead

**Port 8000 in use?**
- Change the port in `docker-compose.yml` (line with `8000:8000`)
- Update your connection URL in the app

**Can't connect?**
- Check ChromaDB is running: `curl http://localhost:8000/api/v1/heartbeat`
- Check Docker logs: `npm run chroma:logs`
- Make sure no firewall is blocking port 8000

