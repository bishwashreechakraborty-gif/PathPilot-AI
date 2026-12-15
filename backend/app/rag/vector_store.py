"""ChromaDB persistent vector store with strict per-student isolation."""

import logging
from functools import lru_cache

import chromadb
from app.core.config import get_settings

logger = logging.getLogger("pathpilot.vector_store")

COLLECTION_NAME = "pathpilot_documents"


class VectorStoreService:
    """Manages document chunk embeddings in ChromaDB scoped strictly by user_id."""

    def __init__(self, persist_dir: str):
        self.client = chromadb.PersistentClient(path=persist_dir)
        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )

    def upsert_chunks(
        self,
        ids: list[str],
        embeddings: list[list[float]],
        documents: list[str],
        metadatas: list[dict],
    ) -> None:
        if not ids:
            return
        self.collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas,
        )

    def query_user_chunks(
        self,
        user_id: str,
        query_embedding: list[float],
        top_k: int = 5,
        document_ids: list[str] | None = None,
    ) -> list[dict]:
        """Query chunks strictly belonging to user_id (and optional document_ids)."""
        if document_ids:
            where_filter: dict = {
                "$and": [
                    {"user_id": {"$eq": user_id}},
                    {"document_id": {"$in": document_ids}},
                ]
            }
        else:
            where_filter = {"user_id": {"$eq": user_id}}

        total = self.collection.count()
        if total == 0:
            return []

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, total),
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )

        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        dists = results.get("distances", [[]])[0]
        ids = results.get("ids", [[]])[0]

        hits = []
        for chunk_id, text, meta, dist in zip(ids, docs, metas, dists, strict=False):
            # Defensive ownership assertion in addition to Chroma metadata filter
            if meta.get("user_id") != user_id:
                continue
            similarity = max(0.0, min(1.0, 1.0 - float(dist)))
            hits.append(
                {
                    "chunk_id": chunk_id,
                    "text": text,
                    "document_id": meta.get("document_id", ""),
                    "filename": meta.get("filename", "Unknown.pdf"),
                    "page_number": int(meta.get("page_number", 1)),
                    "chunk_index": int(meta.get("chunk_index", 0)),
                    "score": round(similarity, 4),
                }
            )
        hits.sort(key=lambda x: x["score"], reverse=True)
        return hits

    def delete_document_chunks(self, user_id: str, document_id: str) -> None:
        self.collection.delete(
            where={
                "$and": [
                    {"user_id": {"$eq": user_id}},
                    {"document_id": {"$eq": document_id}},
                ]
            }
        )


@lru_cache
def get_vector_store() -> VectorStoreService:
    settings = get_settings()
    settings.ensure_directories()
    return VectorStoreService(settings.CHROMA_PERSIST_DIR)
