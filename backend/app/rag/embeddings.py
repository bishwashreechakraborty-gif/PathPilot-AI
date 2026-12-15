"""Embedding provider using Sentence Transformers with deterministic offline fallback."""

import hashlib
import logging
import re
from collections.abc import Sequence
from functools import lru_cache

import numpy as np
from app.core.config import get_settings

logger = logging.getLogger("pathpilot.embeddings")

EMBEDDING_DIM = 384


def _deterministic_hash_embedding(text: str, dim: int = EMBEDDING_DIM) -> list[float]:
    """Produce a normalized 384-d semantic-lexical vector when HF weights are unavailable offline."""
    vec = np.zeros(dim, dtype=np.float32)
    tokens = re.findall(r"[a-z0-9_+#.-]+", text.lower())
    if not tokens:
        vec[0] = 1.0
        return vec.tolist()

    # Unigrams + bigrams hashed with signed feature hashing
    features = list(tokens) + [f"{tokens[i]}_{tokens[i + 1]}" for i in range(len(tokens) - 1)]
    for feat in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        weight = 1.5 if "_" in feat else 1.0
        vec[idx] += sign * weight

    norm = float(np.linalg.norm(vec))
    if norm > 0:
        vec /= norm
    return vec.tolist()


class EmbeddingService:
    """Wraps SentenceTransformer with graceful offline fallback."""

    def __init__(self, model_name: str):
        self.model_name = model_name
        self._model = None
        self._tried_load = False

    def _ensure_model(self):
        if self._tried_load:
            return self._model
        self._tried_load = True
        import os

        try:
            from sentence_transformers import SentenceTransformer

            self._model = SentenceTransformer(self.model_name, local_files_only=True)
            logger.info("Loaded cached SentenceTransformer model: %s", self.model_name)
        except Exception as exc:
            if os.environ.get("HF_HUB_OFFLINE") == "1" or os.environ.get("PATHPILOT_OFFLINE_EMBEDDINGS") == "1":
                logger.info("Offline mode enabled; using deterministic 384-d hash embeddings.")
                self._model = None
                return self._model
            try:
                from sentence_transformers import SentenceTransformer

                self._model = SentenceTransformer(self.model_name)
                logger.info("Downloaded SentenceTransformer model: %s", self.model_name)
            except Exception as exc2:
                logger.warning(
                    "SentenceTransformer '%s' unavailable (%s / %s); using deterministic hash embeddings.",
                    self.model_name,
                    type(exc).__name__,
                    type(exc2).__name__,
                )
                self._model = None
        return self._model

    @property
    def backend_name(self) -> str:
        model = self._ensure_model()
        return "sentence_transformer" if model is not None else "hash_fallback"

    def embed_texts(self, texts: Sequence[str]) -> list[list[float]]:
        if not texts:
            return []
        model = self._ensure_model()
        if model is not None:
            vectors = model.encode(list(texts), normalize_embeddings=True, show_progress_bar=False)
            return [v.tolist() for v in vectors]
        return [_deterministic_hash_embedding(t) for t in texts]

    def embed_query(self, query: str) -> list[float]:
        return self.embed_texts([query])[0]


@lru_cache
def get_embedding_service() -> EmbeddingService:
    settings = get_settings()
    return EmbeddingService(settings.EMBEDDING_MODEL)
