import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  deleteQuestion as apiDeleteQuestion,
  fetchCategories,
  fetchQuestions,
  fetchQuestionsByCategory,
  searchQuestions,
} from '../services/api';
import { getCategoryMeta } from '../utils/categories';
import Question from './Question';
import Search from './Search';
import { useToast } from './Toast';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CategoryIcon,
  PlusIcon,
} from './Icons';

const QUESTIONS_PER_PAGE = 10;

function QuestionView() {
  const { addToast } = useToast();

  const [questions, setQuestions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [archiveTotal, setArchiveTotal] = useState(0);
  const [categories, setCategories] = useState({});
  const [categoryCounts, setCategoryCounts] = useState({});
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const syncCategoryCounts = useCallback(async () => {
    try {
      const catRes = await fetchCategories();
      if (catRes.categories) setCategories(catRes.categories);
      if (catRes.category_counts) setCategoryCounts(catRes.category_counts);
      if (typeof catRes.total_questions === 'number') {
        setArchiveTotal(catRes.total_questions);
      }
    } catch (err) {
      // Non-fatal: categories will also populate from /questions
    }
  }, []);

  const loadQuestions = useCallback(
    async ({ targetPage = 1, categoryId = null, query = '' } = {}) => {
      setLoading(true);
      setError(null);

      try {
        if (query) {
          const data = await searchQuestions(query);
          setQuestions(data.questions || []);
          setTotalQuestions(data.total_questions || 0);
          setPage(1);
        } else if (categoryId !== null) {
          const data = await fetchQuestionsByCategory(categoryId, targetPage);
          setQuestions(data.questions || []);
          setTotalQuestions(data.total_questions || 0);
          setPage(targetPage);
        } else {
          const data = await fetchQuestions(targetPage);
          setQuestions(data.questions || []);
          setTotalQuestions(data.total_questions || 0);
          setArchiveTotal(data.total_questions || 0);
          if (data.categories) setCategories(data.categories);
          if (data.category_counts) setCategoryCounts(data.category_counts);
          setPage(targetPage);
        }
      } catch (err) {
        if (err.status === 404 && targetPage > 1) {
          await loadQuestions({
            targetPage: targetPage - 1,
            categoryId,
            query,
          });
          return;
        }
        setError(
          err.message ||
            'Unable to connect to the Trivia API. Make sure the Flask backend is running.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadQuestions({ targetPage: 1, categoryId: null, query: '' });
  }, [loadQuestions]);

  const handleSelectAll = () => {
    setActiveCategoryId(null);
    setSearchTerm('');
    loadQuestions({ targetPage: 1, categoryId: null, query: '' });
  };

  const handleSelectCategory = (id) => {
    const numericId = Number(id);
    setActiveCategoryId(numericId);
    setSearchTerm('');
    loadQuestions({ targetPage: 1, categoryId: numericId, query: '' });
  };

  const handleSearch = (term) => {
    setActiveCategoryId(null);
    setSearchTerm(term);
    loadQuestions({ targetPage: 1, categoryId: null, query: term });
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    loadQuestions({ targetPage: 1, categoryId: activeCategoryId, query: '' });
  };

  const handlePageChange = (nextPage) => {
    if (nextPage === page) return;
    loadQuestions({
      targetPage: nextPage,
      categoryId: activeCategoryId,
      query: searchTerm,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    try {
      await apiDeleteQuestion(id);
      addToast(`Question #${String(id).padStart(3, '0')} removed from archive.`, 'success');

      const remainingOnPage = questions.length - 1;
      const nextPage = remainingOnPage <= 0 && page > 1 ? page - 1 : page;

      await Promise.all([
        loadQuestions({
          targetPage: nextPage,
          categoryId: activeCategoryId,
          query: searchTerm,
        }),
        syncCategoryCounts(),
      ]);
    } catch (err) {
      addToast(err.message || 'Unable to delete question.', 'error');
      throw err;
    }
  };

  const activeCategoryName =
    activeCategoryId !== null ? categories[activeCategoryId] : null;
  const maxPage = Math.ceil(totalQuestions / QUESTIONS_PER_PAGE);
  const startIdx = totalQuestions === 0 ? 0 : (page - 1) * QUESTIONS_PER_PAGE + 1;
  const endIdx = Math.min(page * QUESTIONS_PER_PAGE, totalQuestions);

  const headingTitle = searchTerm
    ? `Results for “${searchTerm}”`
    : activeCategoryName || 'All Questions';

  const headingSubtitle = searchTerm
    ? 'Full-text matches across the question archive.'
    : activeCategoryName
    ? getCategoryMeta(activeCategoryName).tagline
    : 'Browse, inspect, and curate trivia entries across every editorial section.';

  return (
    <section className="archive-page">
      <div className="archive-header">
        <div className="archive-header__titles">
          <span className="eyebrow">QUESTION ARCHIVE</span>
          <div className="archive-header__title-row">
            <h1 className="archive-header__title">{headingTitle}</h1>
            <span className="archive-header__count font-mono">
              {totalQuestions} {totalQuestions === 1 ? 'ENTRY' : 'ENTRIES'}
            </span>
          </div>
          <p className="archive-header__subtitle">{headingSubtitle}</p>
        </div>

        <Search
          value={searchTerm}
          onSearch={handleSearch}
          onClear={handleClearSearch}
        />
      </div>

      <div className="archive-grid">
        <aside className="section-rail" aria-label="Filter by category">
          <div className="section-rail__heading">
            <span className="eyebrow">SECTIONS</span>
            <span className="eyebrow font-mono">
              {Object.keys(categories).length}
            </span>
          </div>

          <ul className="section-rail__list">
            <li>
              <button
                type="button"
                className={`section-rail__item ${
                  activeCategoryId === null && !searchTerm
                    ? 'section-rail__item--active'
                    : ''
                }`}
                onClick={handleSelectAll}
                aria-current={
                  activeCategoryId === null && !searchTerm ? 'true' : undefined
                }
              >
                <span className="section-rail__label">
                  <span className="section-rail__icon">
                    <CategoryIcon name="all" size={15} />
                  </span>
                  <span>All Sections</span>
                </span>
                <span className="section-rail__count font-mono">
                  {String(archiveTotal).padStart(2, '0')}
                </span>
              </button>
            </li>

            {Object.keys(categories).map((id) => {
              const name = categories[id];
              const meta = getCategoryMeta(name);
              const isSelected = Number(id) === activeCategoryId;
              const count = categoryCounts[id];

              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`section-rail__item ${
                      isSelected ? 'section-rail__item--active' : ''
                    }`}
                    style={{ '--cat-color': meta.color }}
                    onClick={() => handleSelectCategory(id)}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    <span className="section-rail__label">
                      <span className="section-rail__icon">
                        <CategoryIcon name={name} size={15} />
                      </span>
                      <span>{name}</span>
                    </span>
                    {typeof count === 'number' && (
                      <span className="section-rail__count font-mono">
                        {String(count).padStart(2, '0')}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="section-rail__cta">
            <Link to="/add" className="btn btn--ghost section-rail__cta-btn">
              <PlusIcon size={15} />
              <span>Compose Entry</span>
            </Link>
          </div>
        </aside>

        <div className="archive-content">
          {(searchTerm || activeCategoryName) && (
            <div className="filter-banner">
              <span>
                Showing{' '}
                {searchTerm ? (
                  <>
                    matches for <strong>“{searchTerm}”</strong>
                  </>
                ) : (
                  <>
                    section <strong>{activeCategoryName}</strong>
                  </>
                )}
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={handleSelectAll}
              >
                Clear filter
              </button>
            </div>
          )}

          {loading ? (
            <div className="questions-feed" aria-busy="true" aria-label="Loading questions">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton-card">
                  <div className="skeleton-line skeleton-line--short" />
                  <div className="skeleton-line skeleton-line--title" />
                  <div className="skeleton-line skeleton-line--mid" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="empty-state" role="alert">
              <h2 className="empty-state__title">Could not load the archive</h2>
              <p className="empty-state__body">{error}</p>
              <div className="empty-state__actions">
                <button
                  type="button"
                  className="btn btn--ink"
                  onClick={() =>
                    loadQuestions({
                      targetPage: page,
                      categoryId: activeCategoryId,
                      query: searchTerm,
                    })
                  }
                >
                  Try again
                </button>
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="empty-state">
              <h2 className="empty-state__title">No matching entries</h2>
              <p className="empty-state__body">
                {searchTerm
                  ? `Nothing in the archive matched “${searchTerm}”. Try a broader keyword or clear your search.`
                  : 'This section has no trivia questions yet. Compose the first entry to start building it.'}
              </p>
              <div className="empty-state__actions">
                {(searchTerm || activeCategoryId !== null) && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={handleSelectAll}
                  >
                    View all sections
                  </button>
                )}
                <Link to="/add" className="btn btn--ink">
                  <PlusIcon size={15} />
                  <span>Compose a question</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="questions-feed">
                {questions.map((q) => (
                  <Question
                    key={q.id}
                    id={q.id}
                    question={q.question}
                    answer={q.answer}
                    category={categories[q.category]}
                    difficulty={q.difficulty}
                    onDelete={handleDelete}
                  />
                ))}
              </div>

              {!searchTerm && maxPage > 1 && (
                <nav className="pagination-bar" aria-label="Question pagination">
                  <span className="pagination-bar__summary font-mono">
                    SHOWING {startIdx}–{endIdx} OF {totalQuestions}
                  </span>
                  <div className="pagination-bar__controls">
                    <button
                      type="button"
                      className="page-btn"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page <= 1}
                      aria-label="Previous page"
                    >
                      <ArrowLeftIcon size={14} />
                    </button>

                    {Array.from({ length: maxPage }, (_, idx) => idx + 1).map(
                      (num) => (
                        <button
                          key={num}
                          type="button"
                          className={`page-btn ${
                            num === page ? 'page-btn--active' : ''
                          }`}
                          onClick={() => handlePageChange(num)}
                          aria-current={num === page ? 'page' : undefined}
                        >
                          {num}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      className="page-btn"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page >= maxPage}
                      aria-label="Next page"
                    >
                      <ArrowRightIcon size={14} />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default QuestionView;
