"""FastAPI application for Mental Math Trainer."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from models import QuestionConfig
from question_generator import generate_questions

app = FastAPI(title="Mental Math Trainer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve frontend static files
frontend_path = Path(__file__).parent.parent / "frontend"
app.mount("/static", StaticFiles(directory=str(frontend_path)), name="static")


@app.get("/")
async def root():
    """Serve the main SPA HTML."""
    index_path = frontend_path / "index.html"
    return FileResponse(index_path)


@app.post("/api/generate")
async def generate(config: QuestionConfig) -> list[dict]:
    """Generate questions based on configuration."""
    questions = generate_questions(
        operations=config.operations,
        include_decimals=config.include_decimals,
        include_percentages=config.include_percentages,
        format=config.format,
        num_questions=config.num_questions,
    )
    return [q.model_dump() for q in questions]
