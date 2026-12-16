import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories, fetchNextQuizQuestion } from '../services/api';
import { getCategoryMeta, getDifficultyLabel } from '../utils/categories';
import { useToast } from './Toast';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CategoryIcon,
  CheckIcon,
  CloseIcon,
  RefreshIcon,
} from './Icons';
import '../stylesheets/QuizView.css';

const QUESTIONS_PER_PLAY = 5;

function normalizeText(value) {
  return (value || '')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()'"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function evaluateGuess(guess, officialAnswer) {
  const formattedGuess = normalizeText(guess);
  if (!formattedGuess) return false;
  const answerTokens = normalizeText(officialAnswer)
    .split(' ')
    .filter(Boolean);
  if (answerTokens.length === 0) return false;
  return answerTokens.every((token) => formattedGuess.includes(token));
}

function getEditorialRank(correct, total) {
  if (total === 0) return 'Opening Edition';
  const ratio = correct / total;
  if (ratio === 1) return 'Editor-in-Chief';
  if (ratio >= 0.8) return 'Senior Correspondent';
  if (ratio >= 0.6) return 'Sharp Reader';
  if (ratio >= 0.4) return 'Staff Writer';
  return 'First Draft';
}

function QuizView() {
  const { addToast } = useToast();
  const guessInputRef = useRef(null);

  const [categories, setCategories] = useState({});
  const [categoryCounts, setCategoryCounts] = useState({});
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [quizCategory, setQuizCategory] = useState(null);
  const [previousQuestions, setPreviousQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [guess, setGuess] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [lastOutcome, setLastOutcome] = useState(null); // { isCorrect, skipped, guess }
  const [roundHistory, setRoundHistory] = useState([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [forceEnd, setForceEnd] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((res) => {
        if (!active) return;
        setCategories(res.categories || {});
        setCategoryCounts(res.category_counts || {});
        setTotalAvailable(res.total_questions || 0);
      })
      .catch(() => {
        if (active) {
          addToast('Unable to load quiz sections. Is the backend running?', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingCategories(false);
      });

    return () => {
      active = false;
    };
  }, [addToast]);

  const requestQuestion = useCallback(
    async (categoryObj, askedIds) => {
      setLoadingQuestion(true);
      try {
        const res = await fetchNextQuizQuestion({
          previousQuestions: askedIds,
          quizCategory: categoryObj,
        });

        setShowAnswer(false);
        setLastOutcome(null);
        setGuess('');
        setPreviousQuestions(askedIds);

        if (res.question) {
          setCurrentQuestion(res.question);
          setForceEnd(false);
        } else {
          setCurrentQuestion(null);
          setForceEnd(true);
        }
      } catch (err) {
        addToast(err.message || 'Unable to load the next question.', 'error');
      } finally {
        setLoadingQuestion(false);
      }
    },
    [addToast]
  );

  const startRound = (categoryObj) => {
    setQuizCategory(categoryObj);
    setPreviousQuestions([]);
    setRoundHistory([]);
    setStreak(0);
    setBestStreak(0);
    setForceEnd(false);
    setShowAnswer(false);
    setLastOutcome(null);
    setGuess('');
    requestQuestion(categoryObj, []);
  };

  const restartSameCategory = () => {
    if (!quizCategory) return;
    startRound(quizCategory);
  };

  const resetToSelection = () => {
    setQuizCategory(null);
    setPreviousQuestions([]);
    setCurrentQuestion(null);
    setRoundHistory([]);
    setStreak(0);
    setBestStreak(0);
    setShowAnswer(false);
    setLastOutcome(null);
    setGuess('');
    setForceEnd(false);
  };

  const handleNext = useCallback(() => {
    if (!quizCategory || loadingQuestion) return;
    const updatedAsked =
      currentQuestion && currentQuestion.id
        ? [...previousQuestions, currentQuestion.id]
        : previousQuestions;

    if (updatedAsked.length >= QUESTIONS_PER_PLAY) {
      setPreviousQuestions(updatedAsked);
      setForceEnd(true);
      return;
    }

    requestQuestion(quizCategory, updatedAsked);
  }, [quizCategory, loadingQuestion, currentQuestion, previousQuestions, requestQuestion]);

  // Focus input when a fresh question appears
  useEffect(() => {
    if (quizCategory && !showAnswer && !forceEnd && !loadingQuestion && guessInputRef.current) {
      guessInputRef.current.focus();
    }
  }, [quizCategory, showAnswer, forceEnd, loadingQuestion, currentQuestion]);

  // Allow pressing Enter to advance while viewing answer feedback
  useEffect(() => {
    if (!showAnswer || forceEnd) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAnswer, forceEnd, handleNext]);

  const recordAnswer = (submittedGuess, skipped = false) => {
    if (!currentQuestion || showAnswer) return;
    const isCorrect = skipped ? false : evaluateGuess(submittedGuess, currentQuestion.answer);

    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    setBestStreak((prev) => Math.max(prev, nextStreak));

    setLastOutcome({
      isCorrect,
      skipped,
      guess: submittedGuess.trim(),
    });

    setRoundHistory((prev) => [
      ...prev,
      {
        id: currentQuestion.id,
        question: currentQuestion.question,
        answer: currentQuestion.answer,
        category: categories[currentQuestion.category] || quizCategory.type,
        difficulty: currentQuestion.difficulty,
        guess: submittedGuess.trim(),
        skipped,
        isCorrect,
      },
    ]);

    setShowAnswer(true);
  };

  const handleSubmitGuess = (event) => {
    event.preventDefault();
    if (!guess.trim()) return;
    recordAnswer(guess, false);
  };

  const numCorrect = roundHistory.filter((item) => item.isCorrect).length;
  const isRoundComplete =
    forceEnd || previousQuestions.length >= QUESTIONS_PER_PLAY;

  /* ==================== Pre-Play Section Selector ==================== */
  if (!quizCategory) {
    return (
      <section className="quiz-page">
        <div className="quiz-intro">
          <span className="eyebrow">QUIZ EDITION &middot; 5-QUESTION ROUND</span>
          <h1 className="quiz-intro__title">Test Your Recall</h1>
          <p className="quiz-intro__subtitle">
            Choose an editorial section below or play a mixed round across the
            entire archive. Questions never repeat within a session.
          </p>
        </div>

        {loadingCategories ? (
          <div className="quiz-deck-loading font-mono">Loading sections…</div>
        ) : (
          <div className="quiz-deck">
            <button
              type="button"
              className="quiz-featured"
              onClick={() => startRound({ type: 'All Sections', id: 0 })}
              disabled={totalAvailable === 0}
            >
              <div className="quiz-featured__left">
                <span className="eyebrow quiz-featured__eyebrow">
                  MIXED EDITION
                </span>
                <h2 className="quiz-featured__title">All Sections</h2>
                <p className="quiz-featured__desc">
                  A randomized five-question sampler spanning every discipline in
                  the Folio archive.
                </p>
              </div>
              <div className="quiz-featured__right">
                <span className="quiz-featured__count font-mono">
                  {totalAvailable} QUESTIONS
                </span>
                <span className="btn btn--accent">
                  <span>Begin Round</span>
                  <ArrowRightIcon size={15} />
                </span>
              </div>
            </button>

            <div className="quiz-sections-grid">
              {Object.keys(categories).map((id) => {
                const name = categories[id];
                const meta = getCategoryMeta(name);
                const count = categoryCounts[id];
                const isEmpty = typeof count === 'number' && count === 0;

                return (
                  <button
                    key={id}
                    type="button"
                    className="quiz-section-card"
                    style={{
                      '--cat-color': meta.color,
                      '--cat-tint': meta.tint,
                      '--cat-border': meta.border,
                    }}
                    disabled={isEmpty}
                    onClick={() =>
                      startRound({ type: name, id: Number(id) })
                    }
                  >
                    <div className="quiz-section-card__top">
                      <span className="quiz-section-card__icon">
                        <CategoryIcon name={name} size={18} />
                      </span>
                      {typeof count === 'number' && (
                        <span className="quiz-section-card__count font-mono">
                          {String(count).padStart(2, '0')}{' '}
                          {count === 1 ? 'ENTRY' : 'ENTRIES'}
                        </span>
                      )}
                    </div>
                    <h3 className="quiz-section-card__title">{name}</h3>
                    <p className="quiz-section-card__tagline">{meta.tagline}</p>
                    <span className="quiz-section-card__cta">
                      <span>{isEmpty ? 'No entries yet' : 'Start section'}</span>
                      {!isEmpty && <ArrowRightIcon size={14} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  }

  const activeMeta = getCategoryMeta(quizCategory.type);
  const currentStepIndex = roundHistory.length - (showAnswer ? 1 : 0);
  const questionNumber = Math.min(QUESTIONS_PER_PLAY, currentStepIndex + 1);

  /* ==================== Final Editorial Scorecard ==================== */
  if (isRoundComplete) {
    const totalAnswered = roundHistory.length;
    const accuracy =
      totalAnswered > 0 ? Math.round((numCorrect / totalAnswered) * 100) : 0;
    const rank = getEditorialRank(numCorrect, totalAnswered);

    return (
      <section className="quiz-page quiz-page--narrow">
        <div className="scorecard">
          <div className="scorecard__header">
            <span className="eyebrow">
              ROUND COMPLETE &middot; {quizCategory.type.toUpperCase()}
            </span>
            <h1 className="scorecard__rank">{rank}</h1>
            <div className="scorecard__stats">
              <div className="scorecard__stat">
                <span className="scorecard__stat-value font-display">
                  {numCorrect}
                  <span className="scorecard__stat-denom">/{totalAnswered}</span>
                </span>
                <span className="scorecard__stat-label font-mono">CORRECT</span>
              </div>
              <div className="scorecard__divider" aria-hidden="true" />
              <div className="scorecard__stat">
                <span className="scorecard__stat-value font-display">
                  {accuracy}%
                </span>
                <span className="scorecard__stat-label font-mono">ACCURACY</span>
              </div>
              <div className="scorecard__divider" aria-hidden="true" />
              <div className="scorecard__stat">
                <span className="scorecard__stat-value font-display">
                  {bestStreak}
                </span>
                <span className="scorecard__stat-label font-mono">BEST STREAK</span>
              </div>
            </div>

            <div className="scorecard__actions">
              <button
                type="button"
                className="btn btn--ink btn--lg"
                onClick={restartSameCategory}
              >
                <RefreshIcon size={15} />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--lg"
                onClick={resetToSelection}
              >
                Switch Section
              </button>
              <Link to="/" className="btn btn--subtle btn--lg">
                Browse Archive
              </Link>
            </div>
          </div>

          {roundHistory.length > 0 && (
            <div className="scorecard__ledger">
              <div className="scorecard__ledger-head">
                <span className="eyebrow">ROUND LEDGER</span>
                <span className="eyebrow font-mono">
                  {totalAnswered} {totalAnswered === 1 ? 'QUESTION' : 'QUESTIONS'}
                </span>
              </div>

              <ol className="ledger-list">
                {roundHistory.map((item, idx) => (
                  <li key={`${item.id}-${idx}`} className="ledger-row">
                    <span
                      className={`ledger-row__status ${
                        item.isCorrect
                          ? 'ledger-row__status--correct'
                          : 'ledger-row__status--wrong'
                      }`}
                      aria-label={item.isCorrect ? 'Correct' : 'Incorrect'}
                    >
                      {item.isCorrect ? (
                        <CheckIcon size={14} />
                      ) : (
                        <CloseIcon size={14} />
                      )}
                    </span>
                    <div className="ledger-row__body">
                      <p className="ledger-row__question">{item.question}</p>
                      <div className="ledger-row__answers">
                        <span>
                          <strong className="font-mono">ANSWER:</strong>{' '}
                          {item.answer}
                        </span>
                        {!item.isCorrect && (
                          <span className="ledger-row__guess">
                            <strong className="font-mono">YOUR GUESS:</strong>{' '}
                            {item.skipped ? 'Skipped' : item.guess || '—'}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>
    );
  }

  /* ==================== Active Quiz Stage ==================== */
  const currentCategoryLabel =
    (currentQuestion && categories[currentQuestion.category]) ||
    quizCategory.type;
  const currentCatMeta = getCategoryMeta(currentCategoryLabel);
  const safeDifficulty =
    currentQuestion && currentQuestion.difficulty
      ? Math.min(5, Math.max(1, Number(currentQuestion.difficulty)))
      : 1;
  const isFinalQuestion = previousQuestions.length + 1 >= QUESTIONS_PER_PLAY;

  return (
    <section className="quiz-page quiz-page--narrow">
      <div className="quiz-hud">
        <div className="quiz-hud__left">
          <button
            type="button"
            className="quiz-hud__back"
            onClick={resetToSelection}
          >
            <ArrowLeftIcon size={14} />
            <span>Sections</span>
          </button>
          <span
            className="quiz-hud__section"
            style={{
              '--cat-color': activeMeta.color,
              '--cat-tint': activeMeta.tint,
              '--cat-border': activeMeta.border,
            }}
          >
            <CategoryIcon
              name={quizCategory.id === 0 ? 'all' : quizCategory.type}
              size={13}
            />
            <span>{quizCategory.type}</span>
          </span>
        </div>

        <div className="quiz-hud__progress" aria-label={`Question ${questionNumber} of ${QUESTIONS_PER_PLAY}`}>
          <span className="font-mono quiz-hud__step">
            Q{String(questionNumber).padStart(2, '0')} / 0{QUESTIONS_PER_PLAY}
          </span>
          <div className="quiz-progress-rail" aria-hidden="true">
            {Array.from({ length: QUESTIONS_PER_PLAY }, (_, idx) => {
              const historyItem = roundHistory[idx];
              let modifier = '';
              if (historyItem) {
                modifier = historyItem.isCorrect
                  ? 'quiz-progress-seg--correct'
                  : 'quiz-progress-seg--wrong';
              } else if (idx === currentStepIndex) {
                modifier = 'quiz-progress-seg--current';
              }
              return <span key={idx} className={`quiz-progress-seg ${modifier}`} />;
            })}
          </div>
        </div>

        <div className="quiz-hud__right font-mono">
          <span>SCORE {String(numCorrect).padStart(2, '0')}</span>
          {streak >= 2 && (
            <span className="quiz-hud__streak">STREAK &times;{streak}</span>
          )}
        </div>
      </div>

      <div className="quiz-stage">
        {loadingQuestion || !currentQuestion ? (
          <div className="quiz-stage__loading">
            <div className="skeleton-line skeleton-line--short" />
            <div className="skeleton-line skeleton-line--title" />
            <div className="skeleton-line skeleton-line--mid" />
          </div>
        ) : (
          <>
            <div className="quiz-stage__meta">
              <span
                className="q-card__badge"
                style={{
                  '--cat-color': currentCatMeta.color,
                  '--cat-tint': currentCatMeta.tint,
                  '--cat-border': currentCatMeta.border,
                }}
              >
                <CategoryIcon name={currentCategoryLabel} size={13} />
                <span>{currentCategoryLabel}</span>
              </span>
              <span className="font-mono quiz-stage__diff">
                TIER {safeDifficulty} &middot;{' '}
                {getDifficultyLabel(safeDifficulty).toUpperCase()}
              </span>
            </div>

            <h2 className="quiz-stage__question">{currentQuestion.question}</h2>

            {!showAnswer ? (
              <form className="quiz-form" onSubmit={handleSubmitGuess}>
                <label htmlFor="quiz-guess-input" className="sr-only">
                  Your answer
                </label>
                <input
                  ref={guessInputRef}
                  id="quiz-guess-input"
                  type="text"
                  className="quiz-form__input"
                  placeholder="Type your answer and press Enter…"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  autoComplete="off"
                />
                <div className="quiz-form__actions">
                  <button
                    type="submit"
                    className="btn btn--ink btn--lg"
                    disabled={!guess.trim()}
                  >
                    <span>Submit Answer</span>
                    <ArrowRightIcon size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--lg"
                    onClick={() => recordAnswer('', true)}
                  >
                    Skip &amp; Reveal
                  </button>
                </div>
              </form>
            ) : (
              <div className="quiz-feedback" aria-live="polite">
                <div
                  className={`quiz-verdict ${
                    lastOutcome && lastOutcome.isCorrect
                      ? 'quiz-verdict--correct'
                      : 'quiz-verdict--wrong'
                  }`}
                >
                  <span className="quiz-verdict__icon">
                    {lastOutcome && lastOutcome.isCorrect ? (
                      <CheckIcon size={18} />
                    ) : (
                      <CloseIcon size={18} />
                    )}
                  </span>
                  <div className="quiz-verdict__copy">
                    <strong>
                      {lastOutcome && lastOutcome.isCorrect
                        ? 'Correct!'
                        : lastOutcome && lastOutcome.skipped
                        ? 'Question skipped'
                        : 'Not quite'}
                    </strong>
                    <span>
                      {lastOutcome && lastOutcome.isCorrect
                        ? 'Your answer matched the archive record.'
                        : 'Compare your response with the official answer below.'}
                    </span>
                  </div>
                </div>

                <div className="quiz-compare">
                  <div className="quiz-compare__col">
                    <span className="eyebrow">OFFICIAL ANSWER</span>
                    <p className="quiz-compare__val quiz-compare__val--official">
                      {currentQuestion.answer}
                    </p>
                  </div>
                  <div className="quiz-compare__col">
                    <span className="eyebrow">YOUR RESPONSE</span>
                    <p className="quiz-compare__val">
                      {lastOutcome && lastOutcome.skipped
                        ? 'Skipped'
                        : (lastOutcome && lastOutcome.guess) || '—'}
                    </p>
                  </div>
                </div>

                <div className="quiz-feedback__actions">
                  <button
                    type="button"
                    className="btn btn--ink btn--lg"
                    onClick={handleNext}
                  >
                    <span>
                      {isFinalQuestion ? 'View Final Scorecard' : 'Next Question'}
                    </span>
                    <ArrowRightIcon size={15} />
                  </button>
                  <span className="quiz-feedback__hint font-mono">
                    PRESS ENTER TO CONTINUE
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default QuizView;
