"""Question generation logic with difficulty scaling."""

import random
import uuid
from models import Question


def _rand_int(min_val: int, max_val: int) -> int:
    """Return random integer in [min_val, max_val] inclusive."""
    return random.randint(min_val, max_val)


def _format_number(n: float, decimals: bool, precision: int = 1) -> str:
    """Format number for display."""
    if decimals:
        return str(round(n, precision)) if precision > 0 else str(int(n))
    return str(int(n))


def _generate_wrong_options(correct: float, count: int = 3, decimals: bool = False) -> list[float]:
    """Generate plausible wrong options by perturbing the correct answer."""
    options = set()
    magnitude = max(abs(correct), 1)
    # Perturbations: small offset, double/half for larger numbers, common mistakes
    perturbations = [1, 2, 5, 10, -1, -2, -5, -10]
    # Scale perturbation by magnitude
    scale = max(1, magnitude // 10) if not decimals else 0.1
    for _ in range(count * 2):  # Extra attempts in case of collisions
        offset = random.choice(perturbations) * scale
        if decimals:
            offset = offset * (0.1 ** len(str(int(correct))))
        wrong = correct + offset
        if wrong != correct and wrong not in options and wrong >= 0:
            options.add(round(wrong, 2) if decimals else int(wrong))
        if len(options) >= count:
            break
    # Fallback: ensure we have enough options
    while len(options) < count:
        wrong = correct + random.uniform(-magnitude * 0.2, magnitude * 0.2)
        if wrong != correct and wrong >= 0:
            options.add(round(wrong, 2) if decimals else int(wrong))
    return list(options)[:count]


def generate_addition(decimals: bool, multiple_choice: bool) -> Question:
    """Generate an addition question."""
    if decimals:
        a = round(random.uniform(10, 999), 1)
        b = round(random.uniform(10, 999), 1)
    else:
        a = _rand_int(10, 999)
        b = _rand_int(10, 999)
    correct = a + b
    expr = f"{_format_number(a, decimals)} + {_format_number(b, decimals)}"
    options = None
    if multiple_choice:
        wrong = _generate_wrong_options(correct, 3, decimals)
        options = [correct] + wrong
        random.shuffle(options)
    return Question(
        id=str(uuid.uuid4()),
        expression=expr,
        correct_answer=round(correct, 2),
        options=options,
        operation="addition",
    )


def generate_subtraction(decimals: bool, multiple_choice: bool) -> Question:
    """Generate a subtraction question (ensure positive result)."""
    if decimals:
        a = round(random.uniform(10, 999), 1)
        b = round(random.uniform(10, 999), 1)
    else:
        a = _rand_int(10, 999)
        b = _rand_int(10, 999)
    if a < b:
        a, b = b, a
    correct = a - b
    expr = f"{_format_number(a, decimals)} − {_format_number(b, decimals)}"
    options = None
    if multiple_choice:
        wrong = _generate_wrong_options(correct, 3, decimals)
        options = [correct] + wrong
        random.shuffle(options)
    return Question(
        id=str(uuid.uuid4()),
        expression=expr,
        correct_answer=round(correct, 2),
        options=options,
        operation="subtraction",
    )


def generate_multiplication(decimals: bool, multiple_choice: bool) -> Question:
    """Generate a multiplication question."""
    if decimals:
        a = round(random.uniform(1, 99), 1)
        b = round(random.uniform(1, 99), 1)
    else:
        a = _rand_int(2, 99)
        b = _rand_int(2, 99)
    correct = a * b
    expr = f"{_format_number(a, decimals)} × {_format_number(b, decimals)}"
    options = None
    if multiple_choice:
        wrong = _generate_wrong_options(correct, 3, decimals)
        options = [correct] + wrong
        random.shuffle(options)
    return Question(
        id=str(uuid.uuid4()),
        expression=expr,
        correct_answer=round(correct, 2),
        options=options,
        operation="multiplication",
    )


def generate_division(decimals: bool, multiple_choice: bool) -> Question:
    """Generate division. When decimals=False, use clean division (a*b)/b = a."""
    if decimals:
        divisor = _rand_int(2, 20)
        quotient = round(random.uniform(1, 100), 1)
        dividend = round(divisor * quotient, 1)
        correct = dividend / divisor
        expr = f"{_format_number(dividend, True)} ÷ {divisor}"
    else:
        # Clean division: dividend = divisor * quotient (integers)
        divisor = _rand_int(2, 20)
        quotient = _rand_int(5, 99)
        dividend = divisor * quotient
        correct = quotient
        expr = f"{dividend} ÷ {divisor}"
    options = None
    if multiple_choice:
        wrong = _generate_wrong_options(correct, 3, decimals)
        options = [correct] + wrong
        random.shuffle(options)
    return Question(
        id=str(uuid.uuid4()),
        expression=expr,
        correct_answer=round(correct, 2),
        options=options,
        operation="division",
    )


def generate_percentage(multiple_choice: bool) -> Question:
    """Generate a percentage question. 'X% of Y' or 'X is what % of Y'."""
    variant = random.choice(["of", "what_pct"])
    if variant == "of":
        pct = _rand_int(5, 95)
        base = _rand_int(10, 500)
        correct = round(base * pct / 100, 2)
        expr = f"{pct}% of {base}"
    else:
        part = _rand_int(5, 100)
        whole = _rand_int(part + 1, 500)
        correct = round(100 * part / whole, 1)
        expr = f"{part} is what % of {whole}?"
    options = None
    if multiple_choice:
        wrong = _generate_wrong_options(correct, 3, True)
        options = [correct] + wrong
        random.shuffle(options)
    return Question(
        id=str(uuid.uuid4()),
        expression=expr,
        correct_answer=correct,
        options=options,
        operation="percentage",
    )


GENERATORS = {
    "addition": generate_addition,
    "subtraction": generate_subtraction,
    "multiplication": generate_multiplication,
    "division": generate_division,
    "percentage": generate_percentage,
}


def generate_questions(
    operations: list[str],
    include_decimals: bool,
    include_percentages: bool,
    format: str,
    num_questions: int,
) -> list[Question]:
    """Generate a list of questions based on config."""
    ops = [o for o in operations if o in GENERATORS]
    if include_percentages:
        ops.append("percentage")
    if not ops:
        ops = ["addition"]
    multiple_choice = format == "multiple_choice"
    questions = []
    for _ in range(num_questions):
        op = random.choice(ops)
        if op == "percentage":
            q = generate_percentage(multiple_choice)
        else:
            q = GENERATORS[op](include_decimals, multiple_choice)
        questions.append(q)
    return questions
