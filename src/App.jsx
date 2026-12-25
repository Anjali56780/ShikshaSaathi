
import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function LoadingMessage({ message }) {
  return (
    <div className="ai-loading">
      <div className="loading-spinner"></div>
      <p>{message}</p>
      <small>Please wait while AI prepares your answer.</small>
    </div>
  );
}

function App() {
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState("Hindi");
  const [level, setLevel] = useState("Beginner");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState("");

  const [quiz, setQuiz] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showScore, setShowScore] = useState(false);

  // Separate loading states
  const [loading, setLoading] = useState(false);
  const [aiTeacherLoading, setAiTeacherLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [chapterLearnLoading, setChapterLearnLoading] = useState(false);
  const [chapterQuizLoading, setChapterQuizLoading] = useState(false);

  // Student Feedback
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackUnderstanding, setFeedbackUnderstanding] = useState("");
  const [feedbackLanguage, setFeedbackLanguage] = useState("");
  const [feedbackSuggestion, setFeedbackSuggestion] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const [feedbackHistory, setFeedbackHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("shikshaSaathiFeedback")) || [];
    } catch {
      return [];
    }
  });

  // Learning Streak
  const [learningStreak, setLearningStreak] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("shikshaSaathiStreak")) || {
        count: 0,
        lastDate: ""
      };
    } catch {
      return { count: 0, lastDate: "" };
    }
  });

  // Uploaded PDF
  const [uploaded, setUploaded] = useState(
    () => localStorage.getItem("shikshaSaathiUploaded") === "true"
  );

  // Flashcards
  const [flashcards, setFlashcards] = useState([]);
  const [flippedCards, setFlippedCards] = useState({});

  // Chapters
  const [chapters, setChapters] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("shikshaSaathiChapters")) || [];
    } catch {
      return [];
    }
  });

  const [selectedChapter, setSelectedChapter] = useState("");
  const [chapterExplanation, setChapterExplanation] = useState("");

  // Chapter Doubt Solver
  const [chapterQuestion, setChapterQuestion] = useState("");
  const [chapterAnswer, setChapterAnswer] = useState("");
  const [chapterAskLoading, setChapterAskLoading] = useState(false);

  // Chapter Quiz
  const [chapterQuiz, setChapterQuiz] = useState([]);
  const [chapterQuizAnswers, setChapterQuizAnswers] = useState({});
  const [chapterQuizSubmitted, setChapterQuizSubmitted] = useState(false);
  const [chapterQuizMessage, setChapterQuizMessage] = useState("");

  // Chapter Progress
  const [chapterProgress, setChapterProgress] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("shikshaSaathiChapterProgress")) || {}
      );
    } catch {
      return {};
    }
  });

  // Save data in localStorage
  useEffect(() => {
    localStorage.setItem("shikshaSaathiStreak", JSON.stringify(learningStreak));
  }, [learningStreak]);

  useEffect(() => {
    localStorage.setItem(
      "shikshaSaathiChapterProgress",
      JSON.stringify(chapterProgress)
    );
  }, [chapterProgress]);

  useEffect(() => {
    localStorage.setItem("shikshaSaathiChapters", JSON.stringify(chapters));
  }, [chapters]);

  useEffect(() => {
    localStorage.setItem("shikshaSaathiUploaded", String(uploaded));
  }, [uploaded]);

  useEffect(() => {
    localStorage.setItem(
      "shikshaSaathiFeedback",
      JSON.stringify(feedbackHistory)
    );
  }, [feedbackHistory]);

  // Update Learning Streak
  const updateLearningStreak = () => {
    const today = new Date().toLocaleDateString("en-CA");

    setLearningStreak((previous) => {
      if (previous.lastDate === today) return previous;

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const yesterdayDate = yesterday.toLocaleDateString("en-CA");

      const newCount =
        previous.lastDate === yesterdayDate ? previous.count + 1 : 1;

      return {
        count: newCount,
        lastDate: today
      };
    });
  };

  // Get useful error messages
  const getErrorMessage = (error, fallback) => {
    return error.response?.data?.detail || fallback;
  };

  // Reset learning data after uploading a new PDF
  const resetLearningData = () => {
    setAnswer("");
    setSummary("");
    setQuestion("");

    setQuiz([]);
    setSelectedAnswers({});
    setShowScore(false);

    setFlashcards([]);
    setFlippedCards({});

    setChapters([]);
    setSelectedChapter("");
    setChapterExplanation("");

    setChapterQuestion("");
    setChapterAnswer("");

    setChapterQuiz([]);
    setChapterQuizAnswers({});
    setChapterQuizSubmitted(false);
    setChapterQuizMessage("");

    setChapterProgress({});
  };

  // Upload PDF
  const uploadPDF = async () => {
    if (!file) {
      alert("Please select a PDF first!");
      return;
    }

    const isPDF =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      alert("Please select a valid PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);

      const response = await axios.post(`${API_URL}/upload`, formData);

      resetLearningData();
      setUploaded(true);

      alert(response.data.message || "PDF uploaded successfully!");
    } catch (error) {
      alert(getErrorMessage(error, "Upload failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  // Ask AI Teacher
  const askAI = async () => {
    if (!uploaded) {
      alert("Please upload your PDF first!");
      return;
    }

    if (!question.trim()) {
      alert("Please enter a question!");
      return;
    }

    try {
      setAiTeacherLoading(true);
      setAnswer("");

      const response = await axios.post(`${API_URL}/learn`, {
        question: question.trim(),
        language,
        level
      });

      setAnswer(response.data.answer || "No answer received.");
      updateLearningStreak();
    } catch (error) {
      setAnswer(getErrorMessage(error, "Something went wrong."));
    } finally {
      setAiTeacherLoading(false);
    }
  };

  // Generate Summary
  const generateSummary = async () => {
    if (!uploaded) {
      alert("Please upload your PDF first!");
      return;
    }

    try {
      setSummaryLoading(true);
      setSummary("");

      const response = await axios.post(
        `${API_URL}/summarize`,
        null,
        { params: { language } }
      );

      setSummary(response.data.summary || "No summary received.");
      updateLearningStreak();
    } catch (error) {
      setSummary(
        getErrorMessage(error, "Could not generate summary.")
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // Generate Full PDF Quiz
  const generateQuiz = async () => {
    if (!uploaded) {
      alert("Please upload your PDF first!");
      return;
    }

    try {
      setQuizLoading(true);
      setQuiz([]);
      setSelectedAnswers({});
      setShowScore(false);

      const response = await axios.post(
        `${API_URL}/quiz`,
        null,
        { params: { language } }
      );

      setQuiz(response.data.questions || []);
    } catch (error) {
      alert(getErrorMessage(error, "Could not generate quiz."));
    } finally {
      setQuizLoading(false);
    }
  };

  // Submit Full PDF Quiz
  const submitQuiz = () => {
    if (Object.keys(selectedAnswers).length !== quiz.length) {
      alert("Please answer all questions before submitting.");
      return;
    }

    setShowScore(true);
    updateLearningStreak();
  };

  // Generate Flashcards
  const generateFlashcards = async () => {
    if (!uploaded) {
      alert("Please upload your PDF first!");
      return;
    }

    try {
      setFlashcardsLoading(true);
      setFlashcards([]);
      setFlippedCards({});

      const response = await axios.post(
        `${API_URL}/flashcards`,
        null,
        { params: { language } }
      );

      setFlashcards(response.data.flashcards || []);
      updateLearningStreak();
    } catch (error) {
      alert(getErrorMessage(error, "Could not generate flashcards."));
    } finally {
      setFlashcardsLoading(false);
    }
  };

  // Flip Flashcard
  const flipCard = (index) => {
    setFlippedCards((previous) => ({
      ...previous,
      [index]: !previous[index]
    }));
  };

  // Generate Chapters
  const generateChapters = async () => {
    if (!uploaded) {
      alert("Please upload your PDF first!");
      return;
    }

    try {
      setChaptersLoading(true);

      const response = await axios.post(`${API_URL}/chapters`);

      setChapters(response.data.chapters || []);
      setSelectedChapter("");
      setChapterExplanation("");
      setChapterQuestion("");
      setChapterAnswer("");
      setChapterQuiz([]);
      setChapterQuizAnswers({});
      setChapterQuizSubmitted(false);
      setChapterQuizMessage("");
    } catch (error) {
      alert(getErrorMessage(error, "Could not identify chapters."));
    } finally {
      setChaptersLoading(false);
    }
  };

  // Select Chapter
  const selectChapter = (title) => {
    setSelectedChapter(title);

    setChapterExplanation("");
    setChapterQuestion("");
    setChapterAnswer("");

    setChapterQuiz([]);
    setChapterQuizAnswers({});
    setChapterQuizSubmitted(false);
    setChapterQuizMessage("");
  };

  // Learn Selected Chapter
  const learnSelectedChapter = async () => {
    if (!selectedChapter) {
      alert("Please select a chapter first!");
      return;
    }

    try {
      setChapterLearnLoading(true);
      setChapterExplanation("");

      const response = await axios.post(`${API_URL}/chapter-learn`, {
        chapter_title: selectedChapter,
        language,
        level
      });

      setChapterExplanation(
        response.data.explanation || "No explanation received."
      );

      updateLearningStreak();
    } catch (error) {
      setChapterExplanation(
        getErrorMessage(error, "Could not explain this chapter.")
      );
    } finally {
      setChapterLearnLoading(false);
    }
  };

  // Ask Chapter Doubt
  const askChapterQuestion = async () => {
    if (!selectedChapter || !chapterQuestion.trim()) {
      alert("Please select a chapter and enter your question!");
      return;
    }

    try {
      setChapterAskLoading(true);
      setChapterAnswer("");

      const response = await axios.post(`${API_URL}/chapter-ask`, {
        chapter_title: selectedChapter,
        question: chapterQuestion.trim(),
        language,
        level
      });

      setChapterAnswer(response.data.answer || "No answer received.");
      updateLearningStreak();
    } catch (error) {
      setChapterAnswer(
        getErrorMessage(error, "Could not answer your question.")
      );
    } finally {
      setChapterAskLoading(false);
    }
  };

  // Generate Chapter Quiz
  const generateChapterQuiz = async () => {
    if (!selectedChapter) {
      alert("Please select a chapter first!");
      return;
    }

    try {
      setChapterQuizLoading(true);
      setChapterQuiz([]);
      setChapterQuizAnswers({});
      setChapterQuizSubmitted(false);
      setChapterQuizMessage("");

      const response = await axios.post(`${API_URL}/chapter-quiz`, {
        chapter_title: selectedChapter,
        language
      });

      setChapterQuiz(response.data.questions || []);
    } catch (error) {
      setChapterQuizMessage(
        getErrorMessage(error, "Could not generate the chapter quiz.")
      );
    } finally {
      setChapterQuizLoading(false);
    }
  };

  // Select Chapter Quiz Answer
  const selectChapterQuizAnswer = (questionIndex, option) => {
    if (chapterQuizSubmitted) return;

    setChapterQuizAnswers((previous) => ({
      ...previous,
      [questionIndex]: option
    }));

    setChapterQuizMessage("");
  };

  // Submit Chapter Quiz
  const submitChapterQuiz = () => {
    if (Object.keys(chapterQuizAnswers).length !== chapterQuiz.length) {
      setChapterQuizMessage("Please answer all questions before submitting.");
      return;
    }

    const correctAnswers = chapterQuiz.filter(
      (item, index) => chapterQuizAnswers[index] === item.answer
    ).length;

    setChapterProgress((previous) => ({
      ...previous,
      [selectedChapter]: {
        score: correctAnswers,
        total: chapterQuiz.length
      }
    }));

    updateLearningStreak();
    setChapterQuizMessage("");
    setChapterQuizSubmitted(true);
  };

  // Chapter Quiz Score
  const chapterQuizScore = chapterQuiz.filter(
    (item, index) => chapterQuizAnswers[index] === item.answer
  ).length;

  // Progress Dashboard
  const completedChapters = Object.keys(chapterProgress).filter(
    (title) => chapters.some((chapter) => chapter.title === title)
  ).length;

  const totalChapters = chapters.length;
  const remainingChapters = Math.max(
    0,
    totalChapters - completedChapters
  );

  const progressPercentage =
    totalChapters > 0
      ? Math.round((completedChapters / totalChapters) * 100)
      : 0;

  const currentChapterScores = Object.entries(chapterProgress).filter(
    ([title]) => chapters.some((chapter) => chapter.title === title)
  );

  const totalCorrectAnswers = currentChapterScores.reduce(
    (sum, [, item]) => sum + item.score,
    0
  );

  const totalQuizQuestions = currentChapterScores.reduce(
    (sum, [, item]) => sum + item.total,
    0
  );

  const averageQuizScore =
    totalQuizQuestions > 0
      ? Math.round(
          (totalCorrectAnswers / totalQuizQuestions) * 100
        )
      : 0;

  // Achievement Badges
  const achievements = [
    {
      title: "First Step",
      icon: "🌱",
      description: "Complete your first chapter",
      unlocked: completedChapters >= 1
    },
    {
      title: "Bookworm",
      icon: "📚",
      description: "Complete 3 chapters",
      unlocked: completedChapters >= 3
    },
    {
      title: "Knowledge Master",
      icon: "🏆",
      description: "Complete all chapters",
      unlocked:
        totalChapters > 0 && completedChapters === totalChapters
    },
    {
      title: "Perfect Score",
      icon: "⭐",
      description: "Get 100% in a chapter quiz",
      unlocked: currentChapterScores.some(
        ([, item]) =>
          item.total > 0 && item.score === item.total
      )
    }
  ];

  // Submit Student Feedback
  const submitFeedback = (e) => {
    e.preventDefault();

    if (
      feedbackRating === 0 ||
      !feedbackUnderstanding ||
      !feedbackLanguage
    ) {
      alert("Please complete the rating and both questions.");
      return;
    }

    const newFeedback = {
      rating: feedbackRating,
      understanding: feedbackUnderstanding,
      language: feedbackLanguage,
      suggestion: feedbackSuggestion.trim(),
      date: new Date().toISOString()
    };

    setFeedbackHistory((previous) => [...previous, newFeedback]);
    setFeedbackSubmitted(true);
  };

  // Reset Feedback Form
  const resetFeedback = () => {
    setFeedbackRating(0);
    setFeedbackUnderstanding("");
    setFeedbackLanguage("");
    setFeedbackSuggestion("");
    setFeedbackSubmitted(false);
  };

  // Text to Speech
  const speakText = (text) => {
    if (!text) return;

    if (!("speechSynthesis" in window)) {
      alert("Text-to-Speech is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    const languageCodes = {
      Hindi: "hi-IN",
      English: "en-IN",
      Hinglish: "hi-IN"
    };

    speech.lang = languageCodes[language] || "en-IN";
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
  };

  // Stop Text to Speech
  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Full PDF Quiz Score
  const score = quiz.filter(
    (item, index) => selectedAnswers[index] === item.answer
  ).length;

  return (
    <div className="app">
      <header className="hero-header">
        <div className="hero-content">
          <span className="hero-badge">
            ✨ AI-Powered Learning Companion
          </span>

          <h1>📚 ShikshaSaathi</h1>

          <p className="hero-tagline">
            Learn in your language. Learn at your pace.
          </p>

          <p className="hero-description">
            Making quality education easier, simpler and accessible
            for every student.
          </p>
        </div>
      </header>

      <main>
        {/* Welcome Section */}
        <section className="welcome-section">
          <h2>Welcome to ShikshaSaathi! 💜</h2>

          <p>
            Your personal AI learning companion. Understand difficult
            topics in your own language and learn at your own pace.
          </p>

          <div className="how-it-works">
            <h3>How It Works</h3>

            <div className="steps-grid">
              <div className="step-card">
                <span>📄</span>
                <h4>1. Upload</h4>
                <p>Upload your study material in PDF format.</p>
              </div>

              <div className="step-card">
                <span>🌐</span>
                <h4>2. Personalise</h4>
                <p>Choose your language and learning level.</p>
              </div>

              <div className="step-card">
                <span>🎓</span>
                <h4>3. Start Learning</h4>
                <p>Explore explanations, quizzes and flashcards.</p>
              </div>
            </div>
          </div>
        </section>

        {/* PDF Upload */}
        <section className="card">
          <h2>📖 Upload Your Study Material</h2>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />

          {file && <p>Selected file: {file.name}</p>}

          <button onClick={uploadPDF} disabled={loading}>
            {loading ? "Please wait..." : "Upload PDF"}
          </button>

          {uploaded && <p>✅ PDF uploaded successfully!</p>}
        </section>

        {/* Language Selection */}
        <section className="card">
          <h2>🌐 Choose Your Language</h2>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="Hindi">Hindi</option>
            <option value="English">English</option>
            <option value="Hinglish">Hinglish</option>
          </select>
        </section>

        {/* Learning Level */}
        <section className="card">
          <h2>🎓 Choose Your Learning Level</h2>

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </section>

        {/* Chapter-wise Learning */}
        <section className="card">
          <h2>📚 Chapter-wise Learning</h2>
          <p>Learn your study material one chapter at a time.</p>

          <button
            onClick={generateChapters}
            disabled={chaptersLoading || !uploaded}
          >
            {chaptersLoading ? "Finding Chapters..." : "Generate Chapters"}
          </button>

          {chaptersLoading && (
            <LoadingMessage message="📚 AI is finding chapters in your PDF..." />
          )}

          {/* Learning Dashboard */}
          {chapters.length > 0 && (
            <div className="answer learning-dashboard">
              <h3 className="dashboard-title">
                📊 Your Learning Dashboard
              </h3>

              <div className="progress-dashboard">
                <div className="progress-stat">
                  <h3>{totalChapters}</h3>
                  <p>Total Chapters</p>
                </div>

                <div className="progress-stat">
                  <h3>{completedChapters}</h3>
                  <p>Completed</p>
                </div>

                <div className="progress-stat">
                  <h3>{remainingChapters}</h3>
                  <p>Remaining</p>
                </div>

                <div className="progress-stat">
                  <h3>{averageQuizScore}%</h3>
                  <p>Average Quiz Score</p>
                </div>
              </div>

              {/* Learning Streak */}
              <div className="streak-card">
                <h3>🔥 Learning Streak</h3>

                <p className="streak-count">
                  {learningStreak.count}{" "}
                  {learningStreak.count === 1 ? "Day" : "Days"}
                </p>

                <p>Keep learning every day!</p>

                <small>
                  {learningStreak.count === 0
                    ? "Start learning today to begin your streak."
                    : "Great work! Come back tomorrow to continue."}
                </small>
              </div>

              {/* Overall Progress */}
              <div className="overall-progress">
                <h3>📈 Overall Learning Progress</h3>
                <p>{progressPercentage}% completed</p>

                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
              </div>

              {totalChapters > 0 &&
                completedChapters === totalChapters && (
                  <p>
                    🏆 Congratulations! You completed all chapters!
                  </p>
                )}

              {/* Achievement Badges */}
              <div className="achievements-section">
                <h3>🏅 Your Achievements</h3>

                <div className="achievements-grid">
                  {achievements.map((achievement) => (
                    <div
                      className={`achievement-card ${
                        achievement.unlocked ? "unlocked" : "locked"
                      }`}
                      key={achievement.title}
                    >
                      <div className="achievement-icon">
                        {achievement.icon}
                      </div>

                      <h4>{achievement.title}</h4>
                      <p>{achievement.description}</p>

                      <small>
                        {achievement.unlocked
                          ? "✅ Unlocked"
                          : "🔒 Locked"}
                      </small>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Chapter List */}
          {chapters.length > 0 && (
            <div className="chapter-list">
              <h3>📖 Your Chapters</h3>

              {chapters.map((chapter, index) => (
                <button
                  type="button"
                  key={`${chapter.title}-${index}`}
                  className={`chapter-item ${
                    selectedChapter === chapter.title
                      ? "selected-chapter"
                      : ""
                  }`}
                  onClick={() => selectChapter(chapter.title)}
                >
                  <h3>
                    Chapter {index + 1}: {chapter.title}
                  </h3>

                  <p>{chapter.description}</p>

                  <small>
                    {chapterProgress[chapter.title]
                      ? `✅ Completed | Score: ${chapterProgress[chapter.title].score}/${chapterProgress[chapter.title].total}`
                      : selectedChapter === chapter.title
                      ? "✓ Selected"
                      : "Click to select this chapter"}
                  </small>
                </button>
              ))}

              <button
                onClick={learnSelectedChapter}
                disabled={chapterLearnLoading || !selectedChapter}
              >
                {chapterLearnLoading ? "Teaching Chapter..." : "Learn This Chapter"}
              </button>

              {chapterLearnLoading && (
                <LoadingMessage message="🎓 AI is preparing your chapter explanation..." />
              )}
            </div>
          )}

          {/* Chapter Explanation */}
          {chapterExplanation && (
            <div className="answer">
              <h3>✨ Chapter Explanation</h3>
              <p>{chapterExplanation}</p>

              <button onClick={() => speakText(chapterExplanation)}>
                🔊 Listen to Chapter
              </button>

              <button onClick={stopSpeaking}>⏹ Stop</button>
            </div>
          )}

          {/* Chapter Doubt Solver */}
          {selectedChapter && (
            <div className="answer">
              <h3>🤔 Ask Your Doubts</h3>

              <p>
                Ask anything about: <strong>{selectedChapter}</strong>
              </p>

              <textarea
                placeholder="Type your question about this chapter..."
                value={chapterQuestion}
                onChange={(e) => setChapterQuestion(e.target.value)}
              />

              <button
                onClick={askChapterQuestion}
                disabled={chapterAskLoading || !chapterQuestion.trim()}
              >
                {chapterAskLoading ? "Finding Answer..." : "Ask AI"}
              </button>

              {chapterAskLoading && (
                <LoadingMessage message="🤔 AI is solving your chapter doubt..." />
              )}

              {chapterAnswer && (
                <div className="answer">
                  <h3>✨ AI Answer</h3>
                  <p>{chapterAnswer}</p>

                  <button onClick={() => speakText(chapterAnswer)}>
                    🔊 Listen to Answer
                  </button>

                  <button onClick={stopSpeaking}>⏹ Stop</button>
                </div>
              )}
            </div>
          )}

          {/* Chapter Quiz */}
          {selectedChapter && (
            <div className="chapter-quiz">
              <h3>🧠 Test Your Understanding</h3>

              <p>
                Generate a quiz based only on:{" "}
                <strong>{selectedChapter}</strong>
              </p>

              <button
                onClick={generateChapterQuiz}
                disabled={chapterQuizLoading}
              >
                {chapterQuizLoading ? "Creating Quiz..." : "Generate Chapter Quiz"}
              </button>

              {chapterQuizLoading && (
                <LoadingMessage message="📝 AI is creating your chapter quiz..." />
              )}

              {chapterQuizMessage && <p>{chapterQuizMessage}</p>}

              {chapterQuiz.map((item, index) => (
                <div className="answer" key={index}>
                  <h3>
                    Question {index + 1}: {item.question}
                  </h3>

                  {item.options.map((option, optionIndex) => (
                    <label
                      key={optionIndex}
                      style={{
                        display: "block",
                        margin: "12px 0"
                      }}
                    >
                      <input
                        type="radio"
                        name={`chapter-question-${index}`}
                        checked={chapterQuizAnswers[index] === option}
                        disabled={chapterQuizSubmitted}
                        onChange={() =>
                          selectChapterQuizAnswer(index, option)
                        }
                      />

                      {option}
                    </label>
                  ))}

                  {chapterQuizSubmitted && (
                    <p>
                      {chapterQuizAnswers[index] === item.answer
                        ? "✅ Correct answer!"
                        : `❌ Correct answer: ${item.answer}`}
                    </p>
                  )}
                </div>
              ))}

              {chapterQuiz.length > 0 && (
                <>
                  <button
                    onClick={submitChapterQuiz}
                    disabled={chapterQuizSubmitted}
                  >
                    Submit Chapter Quiz
                  </button>

                  {chapterQuizSubmitted && (
                    <div className="answer">
                      <h3>🎉 Your Chapter Quiz Result</h3>

                      <p>
                        Correct Answers: {chapterQuizScore} /{" "}
                        {chapterQuiz.length}
                      </p>

                      <p>
                        Percentage:{" "}
                        {Math.round(
                          (chapterQuizScore / chapterQuiz.length) * 100
                        )}
                        %
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        {/* AI Teacher */}
        <section className="card">
          <h2>🤖 Ask Your AI Teacher</h2>

          <textarea
            placeholder="Ask anything about your PDF..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />

          <button
            onClick={askAI}
            disabled={aiTeacherLoading || !uploaded}
          >
            {aiTeacherLoading ? "Thinking..." : "Ask ShikshaSaathi"}
          </button>

          {aiTeacherLoading && (
            <LoadingMessage message="🤖 Your AI teacher is thinking..." />
          )}

          {answer && (
            <div className="answer">
              <h3>✨ AI Explanation</h3>
              <p>{answer}</p>

              <button onClick={() => speakText(answer)}>
                🔊 Listen
              </button>

              <button onClick={stopSpeaking}>
                ⏹ Stop
              </button>
            </div>
          )}
        </section>

        {/* Summary */}
        <section className="card">
          <h2>📚 Generate Chapter Summary</h2>
          <p>Get a simple summary of your uploaded PDF.</p>

          <button
            onClick={generateSummary}
            disabled={summaryLoading || !uploaded}
          >
            {summaryLoading ? "Generating Summary..." : "Generate Summary"}
          </button>

          {summaryLoading && (
            <LoadingMessage message="📚 Your AI teacher is preparing your summary..." />
          )}

          {summary && (
            <div className="answer">
              <h3>✨ Your Summary</h3>
              <p>{summary}</p>

              <button onClick={() => speakText(summary)}>
                🔊 Listen to Summary
              </button>

              <button onClick={stopSpeaking}>⏹ Stop</button>
            </div>
          )}
        </section>

        {/* Full PDF Quiz */}
        <section className="card">
          <h2>🧠 Test Your Knowledge</h2>
          <p>Generate a quiz from your uploaded study material.</p>

          <button
            onClick={generateQuiz}
            disabled={quizLoading || !uploaded}
          >
            {quizLoading ? "Generating Quiz..." : "Generate MCQ Quiz"}
          </button>

          {quizLoading && (
            <LoadingMessage message="🧠 AI is preparing your PDF quiz..." />
          )}

          {quiz.map((item, index) => (
            <div key={index} className="answer">
              <h3>
                Question {index + 1}: {item.question}
              </h3>

              {item.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  style={{
                    display: "block",
                    margin: "12px 0"
                  }}
                >
                  <input
                    type="radio"
                    name={`question-${index}`}
                    checked={selectedAnswers[index] === option}
                    disabled={showScore}
                    onChange={() =>
                      setSelectedAnswers((previous) => ({
                        ...previous,
                        [index]: option
                      }))
                    }
                  />

                  {option}
                </label>
              ))}

              {showScore && (
                <p>
                  {selectedAnswers[index] === item.answer
                    ? "✅ Correct answer!"
                    : `❌ Correct answer: ${item.answer}`}
                </p>
              )}
            </div>
          ))}

          {quiz.length > 0 && (
            <>
              <button
                onClick={submitQuiz}
                disabled={
                  showScore ||
                  Object.keys(selectedAnswers).length !== quiz.length
                }
              >
                Submit Quiz
              </button>

              {showScore && (
                <div className="answer">
                  <h3>🎉 Your Quiz Result</h3>

                  <p>
                    Correct Answers: {score} / {quiz.length}
                  </p>

                  <p>
                    Percentage:{" "}
                    {Math.round((score / quiz.length) * 100)}%
                  </p>
                </div>
              )}
            </>
          )}
        </section>

        {/* Flashcards */}
        <section className="card">
          <h2>🧠 AI Flashcards</h2>
          <p>Revise important concepts using AI-generated flashcards.</p>

          <button
            onClick={generateFlashcards}
            disabled={flashcardsLoading || !uploaded}
          >
            {flashcardsLoading ? "Creating Flashcards..." : "Generate Flashcards"}
          </button>

          {flashcardsLoading && (
            <LoadingMessage message="🎴 AI is creating your flashcards..." />
          )}

          <div className="flashcard-grid">
            {flashcards.map((item, index) => (
              <div
                key={index}
                className="flashcard"
                onClick={() => flipCard(index)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    flipCard(index);
                  }
                }}
              >
                <h3>
                  {flippedCards[index]
                    ? "✨ Answer"
                    : `❓ Question ${index + 1}`}
                </h3>

                <p>
                  {flippedCards[index]
                    ? item.answer
                    : item.question}
                </p>

                <small>
                  Click to{" "}
                  {flippedCards[index]
                    ? "see question"
                    : "reveal answer"}
                </small>
              </div>
            ))}
          </div>
        </section>

        {/* Student Feedback */}
        <section className="card feedback-section">
          <h2>💜 Share Your Learning Experience</h2>

          <p>
            Your feedback helps us make learning easier for every student.
          </p>

          {feedbackSubmitted ? (
            <div className="answer feedback-success">
              <h3>🎉 Thank You for Your Feedback!</h3>
              <p>Your feedback has been saved successfully.</p>

              <button onClick={resetFeedback}>
                Submit Another Feedback
              </button>
            </div>
          ) : (
            <form onSubmit={submitFeedback}>
              <h3>1. How would you rate ShikshaSaathi?</h3>

              <div className="feedback-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    className={
                      feedbackRating >= star ? "star active" : "star"
                    }
                    onClick={() => setFeedbackRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <p>
                {feedbackRating === 0
                  ? "Select your rating"
                  : `${feedbackRating} out of 5 stars`}
              </p>

              <h3>2. Were the explanations easy to understand?</h3>

              <div className="feedback-options">
                {["Easy", "Okay", "Difficult"].map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="understanding"
                      value={option}
                      checked={feedbackUnderstanding === option}
                      onChange={(e) =>
                        setFeedbackUnderstanding(e.target.value)
                      }
                    />

                    {option}
                  </label>
                ))}
              </div>

              <h3>3. Was your selected language helpful?</h3>

              <div className="feedback-options">
                {["Yes", "Somewhat", "No"].map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="languageFeedback"
                      value={option}
                      checked={feedbackLanguage === option}
                      onChange={(e) =>
                        setFeedbackLanguage(e.target.value)
                      }
                    />

                    {option}
                  </label>
                ))}
              </div>

              <h3>4. What should we improve?</h3>

              <textarea
                placeholder="Share your suggestions (optional)..."
                value={feedbackSuggestion}
                onChange={(e) =>
                  setFeedbackSuggestion(e.target.value)
                }
              />

              <button type="submit">
                Submit Feedback 💜
              </button>
            </form>
          )}

          <p className="feedback-count">
            Feedback entries on this device: {feedbackHistory.length}
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;
