import React, { useState } from 'react';
import { getCategoryMeta, getDifficultyLabel } from '../utils/categories';
import { CategoryIcon, EyeIcon, EyeOffIcon, TrashIcon } from './Icons';
import '../stylesheets/Question.css';

function Question({
  id,
  question,
  answer,
  category,
  difficulty = 1,
  onDelete,
  previewMode = false,
  defaultExpanded = false,
}) {
  const [answerVisible, setAnswerVisible] = useState(defaultExpanded);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const categoryName = category || 'General';
  const catMeta = getCategoryMeta(categoryName);
  const safeDifficulty = Math.min(5, Math.max(1, Number(difficulty) || 1));
  const difficultyLabel = getDifficultyLabel(safeDifficulty);
  const formattedId =
    typeof id === 'number' ? `#${String(id).padStart(3, '0')}` : 'DRAFT';

  const handleConfirmDelete = async () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    try {
      await onDelete(id);
    } catch (err) {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <article
      className={`q-card ${previewMode ? 'q-card--preview' : ''}`}
      style={{ '--cat-color': catMeta.color, '--cat-tint': catMeta.tint, '--cat-border': catMeta.border }}
    >
      <header className="q-card__meta">
        <div className="q-card__meta-left">
          <span className="q-card__id font-mono">{formattedId}</span>
          <span className="q-card__badge">
            <CategoryIcon name={categoryName} size={13} />
            <span>{categoryName}</span>
          </span>
          <div
            className="q-card__difficulty"
            title={`Difficulty ${safeDifficulty} of 5 (${difficultyLabel})`}
            aria-label={`Difficulty ${safeDifficulty} of 5, ${difficultyLabel}`}
          >
            <span className="q-card__pips" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((pip) => (
                <span
                  key={pip}
                  className={`q-card__pip ${
                    pip <= safeDifficulty ? 'q-card__pip--filled' : ''
                  }`}
                />
              ))}
            </span>
            <span className="q-card__diff-label font-mono">
              {difficultyLabel}
            </span>
          </div>
        </div>

        {!previewMode && onDelete && (
          <div className="q-card__meta-right">
            {confirmingDelete ? (
              <div className="q-card__confirm" role="group" aria-label="Confirm deletion">
                <span className="q-card__confirm-text">Remove?</span>
                <button
                  type="button"
                  className="btn btn--danger btn--sm q-card__confirm-btn"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                >
                  {deleting ? 'Removing…' : 'Delete'}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm q-card__confirm-btn"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="q-card__delete"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`Delete question ${formattedId}`}
                title="Delete question"
              >
                <TrashIcon size={15} />
              </button>
            )}
          </div>
        )}
      </header>

      <h3 className="q-card__question">
        {question || (
          <span className="q-card__placeholder">
            Your question text will appear here as you compose it…
          </span>
        )}
      </h3>

      <div className="q-card__footer">
        <button
          type="button"
          className={`q-card__toggle ${answerVisible ? 'q-card__toggle--open' : ''}`}
          onClick={() => setAnswerVisible((prev) => !prev)}
          aria-expanded={answerVisible}
        >
          {answerVisible ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
          <span>{answerVisible ? 'Hide Answer' : 'Reveal Answer'}</span>
        </button>
      </div>

      {answerVisible && (
        <div className="q-card__answer" role="region" aria-label="Answer">
          <span className="q-card__answer-eyebrow font-mono">ANSWER</span>
          <p className="q-card__answer-text">
            {answer || (
              <span className="q-card__placeholder">
                Official answer preview…
              </span>
            )}
          </p>
        </div>
      )}
    </article>
  );
}

export default Question;
