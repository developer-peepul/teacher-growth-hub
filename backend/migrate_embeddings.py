
import os
from dotenv import load_dotenv
from supabase import create_client
from main import generate_embedding

load_dotenv("backend/.env")

supabase_url = os.getenv("SUPABASE_URL")
service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not service_key:
    raise RuntimeError("Supabase credentials are missing.")

supabase = create_client(supabase_url, service_key)

chunks = (
    supabase.table("knowledge_chunks")
    .select("id, content")
    .execute()
    .data
)

print(f"Found {len(chunks)} knowledge chunks.")

for chunk in chunks:
    embedding = generate_embedding(
        chunk["content"],
        task_type="RETRIEVAL_DOCUMENT"
    )

    supabase.table("knowledge_chunks").update({
        "embedding": embedding
    }).eq("id", chunk["id"]).execute()

    print(f"Updated chunk: {chunk['id']}")

print("Embedding migration completed.")
