"""Pydantic models for request/response schemas."""

from pydantic import BaseModel


class QuestionConfig(BaseModel):
    """Configuration for question generation."""

    operations: list[str]  # ["addition", "subtraction", "multiplication", "division"]
    include_decimals: bool
    include_percentages: bool
    format: str  # "multiple_choice" | "open_answer"
    num_questions: int
    total_time_seconds: int


class Question(BaseModel):
    """A single generated question."""

    id: str
    expression: str
    correct_answer: float
    options: list[float] | None = None
    operation: str
