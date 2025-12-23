# Chroma Explorer

A modern GUI for exploring and managing ChromaDB collections built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

- **Connection Management**: Configure and test ChromaDB server connections
- **Collection Management**: List, create, and delete collections
- **Document Explorer**: Browse and search documents with pagination
- **Vector Search**: Perform similarity searches with custom vectors
- **Visualization**: 2D scatter plot visualization of embeddings using PCA
- **Import/Export**: Import and export collections in JSON or CSV format

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS** + **Shadcn UI**
- **TanStack Query** (React Query) for data fetching
- **Zustand** for client state management
- **Recharts** for data visualization

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start a local ChromaDB server (choose one method):

   **Option A: Docker (Recommended)**
   ```bash
   npm run chroma:up
   # Or manually:
   docker-compose up -d
   ```

   **Option B: Python**
   ```bash
   pip install chromadb
   chroma run --host localhost --port 8000
   ```

3. (Optional) Add test data:
   ```bash
   pip install chromadb
   npm run chroma:test-data
   # Or manually:
   python3 scripts/test-data.py
   ```

4. Set up environment variables (optional):
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set your ChromaDB server URL (defaults to localhost:8000):
   ```
   CHROMA_BASE_URL=http://localhost:8000
   NEXT_PUBLIC_CHROMA_BASE_URL=http://localhost:8000
   ```

5. Run the development server:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## ChromaDB Server Management

- Start server: `npm run chroma:up` or `docker-compose up -d`
- Stop server: `npm run chroma:down` or `docker-compose down`
- View logs: `npm run chroma:logs` or `docker-compose logs -f chroma`
- Add test data: `npm run chroma:test-data` or `python3 scripts/test-data.py`

Verify ChromaDB is running:
```bash
curl http://localhost:8000/api/v1/heartbeat
```

## Project Structure

```
├── app/
│   ├── (main)/              # Main authenticated routes
│   │   ├── dashboard/       # Collections dashboard
│   │   ├── collections/     # Collection explorer
│   │   └── settings/        # Settings page
│   ├── connect/             # Connection setup page
│   ├── api/                 # API routes
│   │   └── chroma/          # ChromaDB API wrappers
│   └── layout.tsx            # Root layout
├── components/
│   └── ui/                  # Shadcn UI components
├── lib/
│   ├── config/              # Configuration modules
│   ├── math/                # Math utilities (PCA)
│   └── utils.ts             # Utility functions
├── stores/                   # Zustand stores
├── types/                    # TypeScript types
└── config/                   # Configuration files
```

## API Routes

All ChromaDB operations are proxied through Next.js API routes:

- `GET /api/chroma/status` - Check server connection
- `GET /api/chroma/collections/list` - List all collections
- `POST /api/chroma/collections/create` - Create a collection
- `DELETE /api/chroma/collections/delete` - Delete a collection
- `GET /api/chroma/collection/info` - Get collection info
- `GET /api/chroma/collection/items` - Get paginated items
- `POST /api/chroma/collection/search` - Vector similarity search
- `POST /api/chroma/embeddings/fetch` - Fetch embeddings
- `POST /api/chroma/embeddings/reduce` - Reduce embeddings to 2D
- `GET /api/chroma/export` - Export collection
- `POST /api/chroma/import` - Import collection

## Configuration

The app uses a centralized configuration module (`lib/config/chromaConfig.ts`) that:
- Reads from environment variables (server-side: `CHROMA_BASE_URL`, client-side: `NEXT_PUBLIC_CHROMA_BASE_URL`)
- Provides a safe default (`http://localhost:8000`)
- Validates URLs and throws clear errors if misconfigured

## State Management

- **Zustand**: Connection state (URL, API key, connection status) persisted to localStorage
- **TanStack Query**: Server state with intelligent caching:
  - Collections list: 30s stale time, 5min cache
  - Collection info: 60s stale time, 10min cache
  - Paginated items: 30s stale time with placeholder data for smooth pagination

## Performance Optimizations

- Lazy loading of heavy components (Visualization tab)
- Skeleton loaders for better perceived performance
- Query caching with appropriate stale times
- Placeholder data for pagination to prevent loading flashes
- Embeddings only loaded when explicitly requested

## License

MIT

