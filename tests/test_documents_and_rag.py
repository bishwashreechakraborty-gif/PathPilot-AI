"""Tests for Priority 6 (PDF Document Intelligence) and Priority 7 (RAG Academic Assistant)."""

import pymupdf

from tests.conftest import register_and_login


def _make_pdf_bytes(pages: list[str]) -> bytes:
    doc = pymupdf.open()
    for text in pages:
        page = doc.new_page()
        page.insert_text((72, 72), text, fontsize=11)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def test_pdf_validation_rejects_invalid_and_empty_files(client):
    reg = register_and_login(client, "doc_val@pathpilot.edu", "Doc Validator")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # Non-PDF extension
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 400

    # Fake PDF magic bytes
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("fake.pdf", b"NOT_A_PDF_CONTENT", "application/pdf")},
    )
    assert res.status_code == 400

    # Empty PDF bytes
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )
    assert res.status_code == 400


def test_document_upload_isolation_rag_citations_and_delete(client):
    user_a = register_and_login(client, "rag_a@pathpilot.edu", "Student A")
    user_b = register_and_login(client, "rag_b@pathpilot.edu", "Student B")
    headers_a = {"Authorization": f"Bearer {user_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {user_b['access_token']}"}

    pdf_bytes = _make_pdf_bytes([
        (
            "Operating Systems Lecture Notes - Page 1.\n"
            "Virtual memory separates logical memory perceived by processes from physical RAM.\n"
            "A page table maps virtual page numbers to physical frame numbers, assisted by the TLB "
            "(Translation Lookaside Buffer) to reduce memory access latency."
        ),
        (
            "Operating Systems Lecture Notes - Page 2.\n"
            "Thrashing occurs when a process spends more time paging than executing instructions.\n"
            "Working set replacement algorithms mitigate thrashing by tracking active page frames."
        ),
    ])

    upload = client.post(
        "/api/documents/upload",
        headers=headers_a,
        files={"file": ("os_virtual_memory.pdf", pdf_bytes, "application/pdf")},
        data={"subject_tag": "Operating Systems"},
    )
    assert upload.status_code == 201, upload.text
    doc_a = upload.json()
    assert doc_a["filename"] == "os_virtual_memory.pdf"
    assert doc_a["page_count"] == 2
    assert doc_a["chunk_count"] >= 2

    # Isolation: Student B sees 0 documents and cannot fetch or delete Student A's document
    list_b = client.get("/api/documents", headers=headers_b)
    assert list_b.status_code == 200
    assert list_b.json() == []

    get_b = client.get(f"/api/documents/{doc_a['id']}", headers=headers_b)
    assert get_b.status_code == 404

    del_b = client.delete(f"/api/documents/{doc_a['id']}", headers=headers_b)
    assert del_b.status_code == 404

    # Isolation in RAG: Student B asking about TLB gets no citations from Student A's PDF
    chat_b = client.post(
        "/api/chat",
        headers=headers_b,
        json={"question": "What does the TLB do in virtual memory?"},
    )
    assert chat_b.status_code == 200
    assert chat_b.json()["grounded"] is False
    assert chat_b.json()["citations"] == []

    # Grounded RAG query for Student A
    chat_a = client.post(
        "/api/chat",
        headers=headers_a,
        json={"question": "How does the TLB help with virtual memory and page tables?"},
    )
    assert chat_a.status_code == 200, chat_a.text
    res_a = chat_a.json()
    assert res_a["grounded"] is True
    assert len(res_a["citations"]) >= 1
    assert res_a["citations"][0]["filename"] == "os_virtual_memory.pdf"
    assert res_a["citations"][0]["page_number"] in (1, 2)

    # Unrelated question should not fabricate an answer
    unrelated = client.post(
        "/api/chat",
        headers=headers_a,
        json={
            "question": "What is the recipe for chocolate sourdough croissants?",
            "conversation_id": res_a["conversation_id"],
            "min_score": 0.45,
        },
    )
    assert unrelated.status_code == 200
    assert unrelated.json()["grounded"] is False

    # Conversation history persists all turns
    conv_detail = client.get(f"/api/conversations/{res_a['conversation_id']}", headers=headers_a)
    assert conv_detail.status_code == 200
    assert len(conv_detail.json()["messages"]) == 4

    # Document deletion removes DB record and Chroma vectors
    del_a = client.delete(f"/api/documents/{doc_a['id']}", headers=headers_a)
    assert del_a.status_code == 204
    assert client.get("/api/documents", headers=headers_a).json() == []

    post_del_chat = client.post(
        "/api/chat",
        headers=headers_a,
        json={"question": "Explain virtual memory and TLB."},
    )
    assert post_del_chat.status_code == 200
    assert post_del_chat.json()["grounded"] is False
