import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createQuestion, fetchCategories } from '../services/api';
import {
  DIFFICULTY_LABELS,
  getCategoryMeta,
  getDifficultyLabel,
} from '../utils/categories';
import Question from './Question';
import { useToast } from './Toast';
import { ArrowLeftIcon, CategoryIcon, CheckIcon } from './Icons';
import '../stylesheets/FormView.css';

function FormView() {
  const { addToast } = useToast();

  const [categories, setCategories] = useState({});
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [difficulty, setDifficulty] = useState(3);
  const [category, setCategory] = useState(1);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [publishedCount, setPublishedCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((res) => {
        if (!active) return;
        const cats = res.categories || {};
        setCategories(cats);
        const firstKey = Object.keys(cats)[0];
        if (firstKey) {
          setCategory(Number(firstKey));
        }
      })
      .catch(() => {
        if (active) {
          addToast('Unable to load sections from the server.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingCategories(false);
      });

    return () => {
      active = false;
    };
  }, [addToast]);

  const validate = () => {
    const errors = {};
    if (!question.trim()) {
      errors.question = 'Please enter a trivia question.';
    } else if (question.trim().length < 8) {
      errors.question = 'Question should be at least 8 characters long.';
    }
    if (!answer.trim()) {
      errors.answer = 'Please provide the official answer.';
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await createQuestion({
        question: question.trim(),
        answer: answer.trim(),
        difficulty,
        category,
      });

      const sectionName = categories[category] || 'Archive';
      const createdId = result && result.created ? `#${String(result.created).padStart(3, '0')}` : 'New entry';
      addToast(`${createdId} published to ${sectionName}.`, 'success');

      setQuestion('');
      setAnswer('');
      setDifficulty(3);
      setPublishedCount((prev) => prev + 1);
    } catch (err) {
      addToast(err.message || 'Unable to publish question. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setQuestion('');
    setAnswer('');
    setDifficulty(3);
    setFieldErrors({});
  };

  const selectedCategoryName = categories[category] || 'Science';

  return (
    <section className="studio-page">
      <div className="studio-header">
        <div className="studio-header__top">
          <span className="eyebrow">QUESTION STUDIO</span>
          <Link to="/" className="studio-back">
            <ArrowLeftIcon size={14} />
            <span>Back to Archive</span>
          </Link>
        </div>
        <h1 className="studio-header__title">Compose a New Entry</h1>
        <p className="studio-header__subtitle">
          Draft a question, calibrate its difficulty tier, and inspect how it renders in the archive before publishing.
        </p>
      </div>

      <div className="studio-grid">
        <form
          className="studio-form"
          onSubmit={handleSubmit}
          noValidate
          aria-label="Add a new trivia question"
        >
          <div className="field">
            <div className="field__label-row">
              <label htmlFor="compose-question" className="field__label">
                Question Prompt
              </label>
              <span className="field__hint font-mono">
                {question.trim().length} CHARS
              </span>
            </div>
            <textarea
              id="compose-question"
              name="question"
              rows={3}
              className={`field__control field__textarea ${
                fieldErrors.question ? 'field__control--error' : ''
              }`}
              placeholder="e.g., Which physicist formulated the uncertainty principle in 1927?"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (fieldErrors.question) {
                  setFieldErrors((prev) => ({ ...prev, question: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.question)}
            />
            {fieldErrors.question && (
              <span className="field__error" role="alert">
                {fieldErrors.question}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="compose-answer" className="field__label">
              Official Answer
            </label>
            <input
              id="compose-answer"
              type="text"
              name="answer"
              className={`field__control ${
                fieldErrors.answer ? 'field__control--error' : ''
              }`}
              placeholder="e.g., Werner Heisenberg"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (fieldErrors.answer) {
                  setFieldErrors((prev) => ({ ...prev, answer: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.answer)}
            />
            {fieldErrors.answer && (
              <span className="field__error" role="alert">
                {fieldErrors.answer}
              </span>
            )}
          </div>

          <div className="field">
            <div className="field__label-row">
              <span className="field__label" id="section-picker-label">
                Editorial Section
              </span>
              <span className="field__hint font-mono">
                {selectedCategoryName.toUpperCase()}
              </span>
            </div>

            {loadingCategories ? (
              <div className="studio-pills-loading font-mono">
                Loading sections…
              </div>
            ) : (
              <div
                className="section-picker"
                role="radiogroup"
                aria-labelledby="section-picker-label"
              >
                {Object.keys(categories).map((id) => {
                  const numericId = Number(id);
                  const name = categories[id];
                  const meta = getCategoryMeta(name);
                  const isSelected = numericId === Number(category);

                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`section-pill ${
                        isSelected ? 'section-pill--selected' : ''
                      }`}
                      style={{
                        '--cat-color': meta.color,
                        '--cat-tint': meta.tint,
                        '--cat-border': meta.border,
                      }}
                      onClick={() => setCategory(numericId)}
                    >
                      <span className="section-pill__icon">
                        <CategoryIcon name={name} size={15} />
                      </span>
                      <span>{name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="field">
            <div className="field__label-row">
              <span className="field__label" id="difficulty-picker-label">
                Difficulty Tier
              </span>
              <span className="field__hint font-mono">
                {difficulty} / 5 &middot; {getDifficultyLabel(difficulty).toUpperCase()}
              </span>
            </div>

            <div
              className="difficulty-picker"
              role="radiogroup"
              aria-labelledby="difficulty-picker-label"
            >
              {[1, 2, 3, 4, 5].map((tier) => {
                const isSelected = tier === difficulty;
                return (
                  <button
                    key={tier}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`difficulty-option ${
                      isSelected ? 'difficulty-option--selected' : ''
                    }`}
                    onClick={() => setDifficulty(tier)}
                  >
                    <span className="difficulty-option__num font-mono">
                      {tier}
                    </span>
                    <span className="difficulty-option__label">
                      {DIFFICULTY_LABELS[tier]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="studio-form__actions">
            <button
              type="submit"
              className="btn btn--ink btn--lg"
              disabled={submitting}
            >
              <CheckIcon size={16} />
              <span>{submitting ? 'Publishing…' : 'Publish to Archive'}</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--lg"
              onClick={handleReset}
              disabled={submitting}
            >
              Reset
            </button>
            {publishedCount > 0 && (
              <span className="studio-session-count font-mono">
                {publishedCount} ADDED THIS SESSION
              </span>
            )}
          </div>
        </form>

        <aside className="studio-preview" aria-label="Live question card preview">
          <div className="studio-preview__header">
            <span className="eyebrow">LIVE PREVIEW &middot; ARCHIVE CARD</span>
          </div>

          <Question
            question={question.trim()}
            answer={answer.trim()}
            category={selectedCategoryName}
            difficulty={difficulty}
            previewMode
            defaultExpanded
          />

          <div className="studio-note">
            <span className="eyebrow">EDITORIAL NOTE</span>
            <p>
              Keep answers concise and canonical (e.g., <em>“Mona Lisa”</em> rather
              than a full sentence) so players can match them accurately in Quiz
              Edition.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default FormView;
