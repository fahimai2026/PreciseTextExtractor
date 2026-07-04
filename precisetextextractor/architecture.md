# PreciseTextExtractor AI - Architecture Document

## High-Level Architecture
This document describes the clean architecture, DDD, and CQRS patterns applied to the platform.

### Layers
1. **Domain Layer**: Contains business models, entities, and repository interfaces.
2. **Application Layer**: Contains Use Cases (Commands and Queries), following the CQRS pattern.
3. **Infrastructure Layer**: Concrete implementations of repositories (Firestore), AI integrations (Gemini SDK), and OCR abstractors (Tesseract, Cloud Vision).
4. **Presentation Layer (Frontend)**: React with Zustand for state management, React Query for server state, and shadcn/ui for consistent design language.
5. **API Layer (Backend)**: Express.js server exposing REST and WebSockets (via Socket.io) for real-time processing.

### Modules
- **OCR Engine**: Abstraction allowing multiple providers (Tesseract local, Cloud AI).
- **AI Processing Pipeline**: Workflow queue for running AI Correction, Summarization, and Translation sequentially.
- **RAG & Chat**: Embeddings stored in Firestore vector search (or generic embeddings cache) allowing users to query documents.
- **Team Workspace**: RBAC (Admin, Manager, Editor, Viewer) enforced at the API route and Firestore Rules level.

### Deployment / DevOps
- Dockerized setup with single-container deployment on Cloud Run.
- Vite for frontend optimization.
- esbuild for rapid backend bundling.
