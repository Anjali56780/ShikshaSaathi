
import os
import json
import re
import fitz

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

# Load API key
load_dotenv()

app = FastAPI(title="ShikshaSaathi API")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://shiksha-saathi-dlsv.onrender.com"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Connect to Gemini
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

# Store uploaded PDF information
uploaded_text = ""
page_texts = []
chapters = []


# Helper: Check Gemini connection
def check_client():
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is missing. Check your .env file."
        )


# Helper: Check PDF upload
def check_upload():
    if not uploaded_text:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF first."
        )


# Helper: Clean Gemini JSON response
def clean_json(text):
    text = text.strip()

    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)

    return text.strip()


# Helper: Generate Gemini response
def generate_ai(prompt):
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    if not response.text:
        raise ValueError("Empty response from Gemini.")

    return response.text.strip()


# Helper: Get selected chapter
def get_selected_chapter(chapter_title):
    if not chapters:
        raise HTTPException(
            status_code=400,
            detail="Please generate chapters first."
        )

    selected = next(
        (
            chapter for chapter in chapters
            if chapter["title"] == chapter_title
        ),
        None
    )

    if selected is None:
        raise HTTPException(
            status_code=404,
            detail="Chapter not found. Generate chapters again."
        )

    return selected


# Helper: Get selected chapter content
def get_chapter_content(chapter):
    start = chapter["start_page"]
    end = chapter["end_page"]

    content = "\n".join(page_texts[start - 1:end])

    if not content.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable content found for this chapter."
        )

    return content, start, end


@app.get("/")
def home():
    return {"message": "Welcome to ShikshaSaathi!"}


# --------------------------------------------------
# 1. UPLOAD AND READ PDF
# --------------------------------------------------

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):

    global uploaded_text, page_texts, chapters

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file."
        )

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="PDF must be smaller than 10 MB."
        )

    try:
        document = fitz.open(
            stream=content,
            filetype="pdf"
        )

        page_texts = [
            page.get_text().strip()
            for page in document
        ]

        document.close()

        uploaded_text = "\n".join(page_texts)

        if not uploaded_text.strip():
            raise HTTPException(
                status_code=400,
                detail="No readable text found. This PDF may need OCR."
            )

        uploaded_text = uploaded_text[:30000]

        chapters = []

        return {
            "message": "PDF uploaded successfully!",
            "total_pages": len(page_texts)
        }

    except HTTPException:
        raise

    except Exception as error:
        print("PDF error:", error)

        raise HTTPException(
            status_code=400,
            detail="Could not read this PDF."
        )


# --------------------------------------------------
# 2. AI TEACHER
# --------------------------------------------------

class LearnRequest(BaseModel):
    question: str
    language: str = "Hindi"
    level: str = "Beginner"


@app.post("/learn")
def learn(data: LearnRequest):

    check_client()
    check_upload()

    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Use this study material to answer the student.

    STUDY MATERIAL:
    {uploaded_text}

    STUDENT QUESTION:
    {data.question}

    LANGUAGE:
    {data.language}

    STUDENT LEVEL:
    {data.level}

    Instructions:
    1. Explain in very simple language.
    2. Give easy examples.
    3. Preserve important technical terms.
    4. Break difficult topics into small steps.
    5. If the answer is not in the material,
       clearly tell the student.
    """

    try:
        return {"answer": generate_ai(prompt)}

    except Exception as error:
        print("Learn error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not get an answer from Gemini."
        )


# --------------------------------------------------
# 3. PDF SUMMARY
# --------------------------------------------------

@app.post("/summarize")
def summarize(language: str = "Hindi"):

    check_client()
    check_upload()

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Create a short and easy summary of this study material.

    Write in {language}.
    Keep important technical terms in English.
    Use simple words and bullet points.

    STUDY MATERIAL:
    {uploaded_text}
    """

    try:
        return {"summary": generate_ai(prompt)}

    except Exception as error:
        print("Summary error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not generate summary."
        )


# --------------------------------------------------
# 4. GENERAL MCQ QUIZ
# --------------------------------------------------

@app.post("/quiz")
def generate_quiz(language: str = "Hindi"):

    check_client()
    check_upload()

    prompt = f"""
    You are an AI teacher.

    Create 5 multiple-choice questions from the study material.

    Write questions and options in {language}.
    Keep important technical terms in English.

    Return ONLY valid JSON in this format:

    {{
        "questions": [
            {{
                "question": "What is Python?",
                "options": [
                    "A programming language",
                    "An operating system",
                    "A database",
                    "A web browser"
                ],
                "answer": "A programming language"
            }}
        ]
    }}

    STUDY MATERIAL:
    {uploaded_text}
    """

    try:
        result = generate_ai(prompt)
        return json.loads(clean_json(result))

    except Exception as error:
        print("Quiz error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not generate quiz. Please try again."
        )


# --------------------------------------------------
# 5. AI FLASHCARDS
# --------------------------------------------------

@app.post("/flashcards")
def generate_flashcards(language: str = "Hindi"):

    check_client()
    check_upload()

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Create 10 useful flashcards from the study material.

    Write them in {language}.
    Keep important technical terms in English.

    Each flashcard must contain:
    1. A short question.
    2. A clear and simple answer.

    Return ONLY valid JSON in this format:

    {{
        "flashcards": [
            {{
                "question": "What is Python?",
                "answer": "Python is a high-level programming language."
            }}
        ]
    }}

    STUDY MATERIAL:
    {uploaded_text}
    """

    try:
        result = generate_ai(prompt)
        return json.loads(clean_json(result))

    except Exception as error:
        print("Flashcard error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not generate flashcards."
        )


# --------------------------------------------------
# 6. CHAPTER LEARNING REQUEST
# --------------------------------------------------

class ChapterLearnRequest(BaseModel):
    chapter_title: str
    language: str = "Hindi"
    level: str = "Beginner"


# --------------------------------------------------
# 7. CHAPTER QUIZ REQUEST
# --------------------------------------------------

class ChapterQuizRequest(BaseModel):
    chapter_title: str
    language: str = "Hindi"


# --------------------------------------------------
# 8. CHAPTER AI DOUBT SOLVER REQUEST
# --------------------------------------------------

class ChapterAskRequest(BaseModel):
    chapter_title: str
    question: str
    language: str = "Hindi"
    level: str = "Beginner"


# --------------------------------------------------
# 9. IDENTIFY SEPARATE CHAPTERS
# --------------------------------------------------

@app.post("/chapters")
def get_chapters():

    global chapters

    check_client()
    check_upload()

    page_content = ""

    for index, page in enumerate(page_texts):

        if page.strip():
            page_content += (
                f"\n--- PAGE {index + 1} ---\n"
                f"{page}\n"
            )

    page_content = page_content[:30000]

    prompt = f"""
    You are an expert textbook reader.

    Identify separate chapters in this PDF.

    Return ONLY valid JSON in this format:

    {{
        "chapters": [
            {{
                "title": "Introduction to Python",
                "description": "Learn the basics of Python.",
                "start_page": 1,
                "end_page": 5
            }}
        ]
    }}

    IMPORTANT RULES:

    1. Identify separate chapters.
    2. Use actual chapter headings wherever possible.
    3. Every chapter must have its own page range.
    4. Page numbers must match the PAGE markers.
    5. Do not invent unrelated chapter names.
    6. Do not create overlapping page ranges.
    7. If headings are unclear, divide into meaningful topics.
    8. Return up to 15 chapters.
    9. Do not include the same chapter twice.

    PDF CONTENT:
    {page_content}
    """

    try:
        result = generate_ai(prompt)

        chapter_data = json.loads(clean_json(result))
        new_chapters = chapter_data.get("chapters", [])

        if not isinstance(new_chapters, list) or not new_chapters:
            raise ValueError("No chapters found.")

        valid_chapters = []

        for chapter in new_chapters:

            title = str(chapter.get("title", "")).strip()
            description = str(
                chapter.get("description", "")
            ).strip()

            start = int(chapter["start_page"])
            end = int(chapter["end_page"])

            if (
                not title
                or start < 1
                or end < start
                or end > len(page_texts)
            ):
                continue

            valid_chapters.append({
                "title": title,
                "description": description,
                "start_page": start,
                "end_page": end
            })

        if not valid_chapters:
            raise ValueError("No valid chapter page ranges.")

        chapters = valid_chapters

        return {
            "chapters": chapters,
            "total_chapters": len(chapters)
        }

    except Exception as error:
        print("Chapter identification error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not identify chapters. Please try again."
        )


# --------------------------------------------------
# 10. EXPLAIN ONLY THE SELECTED CHAPTER
# --------------------------------------------------

@app.post("/chapter-learn")
def learn_chapter(data: ChapterLearnRequest):

    check_client()
    check_upload()

    selected = get_selected_chapter(data.chapter_title)

    selected_content, start, end = get_chapter_content(selected)

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Teach ONLY the selected chapter.

    CHAPTER TITLE:
    {data.chapter_title}

    CHAPTER CONTENT:
    {selected_content[:20000]}

    LANGUAGE:
    {data.language}

    STUDENT LEVEL:
    {data.level}

    Instructions:
    1. Explain only this selected chapter.
    2. Do not explain other chapters.
    3. Use very simple language.
    4. Break the explanation into small sections.
    5. Give easy real-life examples.
    6. Keep important technical terms in English.
    7. Explain concepts step by step.
    8. Do not add unrelated topics.
    9. If information is missing, say so clearly.
    """

    try:
        explanation = generate_ai(prompt)

        return {
            "chapter": data.chapter_title,
            "start_page": start,
            "end_page": end,
            "explanation": explanation
        }

    except Exception as error:
        print("Chapter learning error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not explain this chapter."
        )


# --------------------------------------------------
# 11. GENERATE QUIZ FOR SELECTED CHAPTER
# --------------------------------------------------

@app.post("/chapter-quiz")
def generate_chapter_quiz(data: ChapterQuizRequest):

    check_client()
    check_upload()

    if not data.chapter_title.strip():
        raise HTTPException(
            status_code=400,
            detail="Please select a chapter."
        )

    selected = get_selected_chapter(data.chapter_title)

    selected_content, start, end = get_chapter_content(selected)

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Create exactly 5 multiple-choice questions
    ONLY from the selected chapter.

    CHAPTER TITLE:
    {data.chapter_title}

    CHAPTER CONTENT:
    {selected_content[:20000]}

    LANGUAGE:
    {data.language}

    IMPORTANT INSTRUCTIONS:

    1. Create exactly 5 questions.
    2. Every question must have exactly 4 options.
    3. Only one option must be correct.
    4. Questions must test understanding, not just memory.
    5. Use simple language.
    6. Keep important technical terms in English.
    7. Do not ask questions from other chapters.
    8. Do not create duplicate questions.
    9. The correct answer must exactly match one option.

    Return ONLY valid JSON in this format:

    {{
        "questions": [
            {{
                "question": "What is a truss?",
                "options": [
                    "A structure made of connected members",
                    "A type of engine",
                    "A programming language",
                    "A type of battery"
                ],
                "answer": "A structure made of connected members"
            }}
        ]
    }}
    """

    try:
        result = generate_ai(prompt)
        quiz_data = json.loads(clean_json(result))

        questions = quiz_data.get("questions", [])

        if not isinstance(questions, list) or len(questions) != 5:
            raise ValueError("Gemini did not return exactly 5 questions.")

        for question in questions:

            options = question.get("options", [])
            answer = question.get("answer", "")

            if (
                not question.get("question")
                or not isinstance(options, list)
                or len(options) != 4
                or answer not in options
            ):
                raise ValueError("Invalid quiz question format.")

        return {
            "chapter": data.chapter_title,
            "start_page": start,
            "end_page": end,
            "questions": questions
        }

    except Exception as error:
        print("Chapter quiz error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not generate chapter quiz. Please try again."
        )


# --------------------------------------------------
# 12. ASK AI ABOUT SELECTED CHAPTER
# --------------------------------------------------

@app.post("/chapter-ask")
def ask_chapter(data: ChapterAskRequest):

    check_client()
    check_upload()

    if not data.chapter_title.strip():
        raise HTTPException(
            status_code=400,
            detail="Please select a chapter."
        )

    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter your question."
        )

    selected = get_selected_chapter(data.chapter_title)

    selected_content, start, end = get_chapter_content(selected)

    prompt = f"""
    You are ShikshaSaathi, a friendly AI teacher.

    Answer the student's question using ONLY the selected chapter.

    CHAPTER:
    {data.chapter_title}

    CHAPTER CONTENT:
    {selected_content[:20000]}

    STUDENT QUESTION:
    {data.question}

    LANGUAGE:
    {data.language}

    STUDENT LEVEL:
    {data.level}

    Instructions:
    1. Explain using very simple words.
    2. Give an easy example.
    3. Break difficult ideas into small steps.
    4. Keep important technical terms in English.
    5. Do not use information from other chapters.
    6. If the answer is not in the chapter, clearly say so.
    7. Be friendly and encouraging.
    """

    try:
        answer = generate_ai(prompt)

        return {
            "chapter": data.chapter_title,
            "answer": answer
        }

    except Exception as error:
        print("Chapter doubt solver error:", error)

        raise HTTPException(
            status_code=502,
            detail="Could not answer your question. Please try again."
        )
