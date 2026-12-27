# ShikshaSaathi – AI-Powered Multilingual Learning Assistant

**Learn without language barriers. Learn at your own pace.**

ShikshaSaathi is an AI-powered learning platform designed to make education easier and more accessible for students, especially first-generation learners who struggle with English study materials and limited learning resources.

It helps students understand their study materials through simple explanations, multilingual support, chapter-wise learning, quizzes and AI-powered assistance.

## Problem Statement

Many students face challenges while learning because of:

- Study materials available mainly in English.
- Difficulty understanding technical terms.
- Limited access to personal tutors.
- Language barriers in higher education.
- Unreliable internet connectivity.

## Our Solution

ShikshaSaathi transforms uploaded study materials into a personalized learning experience using AI.

Students can upload their PDFs, select their preferred language and learning level, and learn through simple explanations and interactive tools.

## Key Features

- **PDF Upload:** Upload study materials and extract their content.
- **Multilingual Learning:** Learn in English, Hindi and Hinglish.
- **AI Teacher:** Get AI-powered answers to your questions.
- **Chapter-wise Learning:** Explore individual chapters with separate explanations.
- **AI Summaries:** Generate easy-to-understand PDF summaries.
- **Interactive Quizzes:** Practice MCQs and check your scores.
- **AI Flashcards:** Learn important concepts using flashcards.
- **Text-to-Speech:** Listen to explanations.
- **Learning Dashboard:** Track learning progress and achievements.
- **Learning Streak:** Track your learning activity.
- **Student Feedback:** Share feedback about the learning experience.

## Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| Vite | Development environment |
| JavaScript | Frontend logic |
| CSS | UI and styling |
| Python | Backend |
| FastAPI | Backend API |
| Gemini AI | AI-powered learning assistance |
| PyMuPDF | PDF text extraction |
| Axios | API communication |
| LocalStorage | Saving learning progress |

## Project Structure

```text
ShikshaSaathi/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env
│
├── public/
│
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Anjali56780/ShikshaSaathi.git
```

```bash
cd ShikshaSaathi
```

### 2. Set Up the Backend

Open a terminal:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the required packages:

```bash
pip install -r requirements.txt
```

### 3. Configure Gemini API Key

Create a `.env` file inside the `backend` folder.

Add your Gemini API key using the environment variable name expected by `main.py`.

**Important:** Never upload your API key to GitHub.

### 4. Start the Backend

From the backend folder, run:

```bash
uvicorn main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 5. Set Up the Frontend

Open another terminal in the main project folder:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:5173`

## Our Vision

We believe every student deserves access to quality education, regardless of their language, financial background or access to learning resources.

**ShikshaSaathi aims to make learning simple, inclusive and accessible for everyone.**

## Developer

**Anjali Priya**

B.Tech
IIIT Jabalpur

GitHub: [Anjali56780](https://github.com/Anjali56780)

---

If you find this project useful, consider giving the repository a star!

**ShikshaSaathi – Making Learning Accessible to Everyone.**
##  Project Screenshots

### 1. Home Page
![Home Page](<shiksha-saathi.png (1).png>)

### 2. Upload and Personalise
![Upload and Personalise](<shiksha-saathi.png (2).png>)

### 3. Learning Dashboard
![Learning Dashboard](<shiksha-saathi.png (3).png>)

### 4. Achievements and Chapters
![Achievements and Chapters](<shiksha-saathi.png (4).png>)

### 5. Ask Your Doubts
![Ask Your Doubts](<shiksha-saathi.png (5).png>)

### 6. Chapter Quiz Result
![Chapter Quiz Result](<shiksha-saathi.png (6).png>)

### 7. Chapter Summary
![Chapter Summary](./shiksha-saathi.png%2810%29.png)

### 8. AI Flashcards
![AI Flashcards](<shiksha-saathi.png (7).png>)

### 9. Feedback Form
![Feedback Form](<shiksha-saathi.png (8).png>)

## Live Demo

Try ShikshaSaathi here:

**[Launch ShikshaSaathi](https://shiksha-saathi-dlsv.onrender.com)**

ShikshaSaathi is an AI-powered multilingual learning assistant that helps students understand study materials in their preferred language.

