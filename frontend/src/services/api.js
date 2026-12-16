async function request(url, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(url, config);
  let data = null;

  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function fetchCategories() {
  return request('/categories', { method: 'GET' });
}

export function fetchQuestions(page = 1) {
  return request(`/questions?page=${page}`, { method: 'GET' });
}

export function fetchQuestionsByCategory(categoryId, page = 1) {
  return request(`/categories/${categoryId}/questions?page=${page}`, {
    method: 'GET',
  });
}

export function searchQuestions(searchTerm) {
  return request('/search', {
    method: 'POST',
    body: JSON.stringify({ searchTerm }),
  });
}

export function createQuestion({ question, answer, difficulty, category }) {
  return request('/questions', {
    method: 'POST',
    body: JSON.stringify({
      question,
      answer,
      difficulty: Number(difficulty),
      category: Number(category),
    }),
  });
}

export function deleteQuestion(id) {
  return request(`/questions/${id}`, {
    method: 'DELETE',
  });
}

export function fetchNextQuizQuestion({ previousQuestions, quizCategory }) {
  return request('/quizzes', {
    method: 'POST',
    body: JSON.stringify({
      previous_questions: previousQuestions,
      quiz_category: quizCategory,
    }),
  });
}
