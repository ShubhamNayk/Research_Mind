import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

CHROMA_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "database", "chroma_db"))
UPLOAD_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "database", "uploads"))

def get_embeddings():
    return HuggingFaceEmbeddings(
        model_name="all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"}
    )

def get_vectorstore():
    return Chroma(
        collection_name="research_docs",
        embedding_function=get_embeddings(),
        persist_directory=CHROMA_PATH
    )

def ingest_pdf(file_path: str, filename: str) -> int:
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunks = splitter.split_documents(documents)
    for chunk in chunks:
        chunk.metadata["source_file"] = filename
    vectorstore = get_vectorstore()
    vectorstore.add_documents(chunks)
    return len(chunks)

def get_retriever(k: int = 4):
    return get_vectorstore().as_retriever(search_kwargs={"k": k})