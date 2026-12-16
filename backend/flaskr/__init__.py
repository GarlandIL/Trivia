import os
from flask import Flask, request, abort, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import random

from models import setup_db, Question, Category


QUESTIONS_PER_PAGE = 10


def paginate_questions(request, selection):
    page = request.args.get('page', 1, type=int)
    start = (page - 1) * QUESTIONS_PER_PAGE
    end = start + QUESTIONS_PER_PAGE
    questions = [question.format() for question in selection]
    current_questions = questions[start:end]
    return current_questions


def create_app(test_config=None):
    # create and configure the app
    app = Flask(__name__)
    setup_db(app)
    
    CORS(app, resources={r"*": {"origins": "*"}})

   
    # Use the after_request decorator to set Access-Control-Allow
    @app.after_request
    def after_request(response):
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers',
                             'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods',
                             'GET,POST,DELETE')
        return response

    
    # Create an endpoint to handle GET requests
    @app.route('/categories')
    def get_all_categories():
        categories = Category.query.order_by(Category.id).all()
        categories_dict = {category.id: category.type for category in categories}
        counts_rows = (
            Question.query.with_entities(
                Question.category, Question.id
            ).all()
        )
        category_counts = {category.id: 0 for category in categories}
        for cat_id, _ in counts_rows:
            if cat_id in category_counts:
                category_counts[cat_id] += 1

        return jsonify({
            'success': True,
            'categories': categories_dict,
            'category_counts': category_counts,
            'total_questions': len(counts_rows),
        })

  
  
    #Create an endpoint to handle GET requests for questions,
    @app.route('/questions')
    def get_questions():
        try:
            # page
            page = request.args.get('page', 1, type=int)

            # questions
            questions = Question.query \
                .order_by(Question.id) \
                .paginate(page=page, per_page=QUESTIONS_PER_PAGE)

            questions_formatted = [
              question.format() for question in questions.items
            ]

            # categories + counts
            categories = Category.query.order_by(Category.id).all()
            categories_formatted = {
              category.id: category.type for category in categories
            }
            category_counts = {category.id: 0 for category in categories}
            for (cat_id,) in Question.query.with_entities(Question.category).all():
                if cat_id in category_counts:
                    category_counts[cat_id] += 1

            if len(questions_formatted) == 0:
                abort(404)
            else:
                return jsonify({
                  'success': True,
                  'questions': questions_formatted,
                  'total_questions': questions.total,
                  'categories': categories_formatted,
                  'category_counts': category_counts,
                  'current_category': None,
                })
        except Exception as e:
            if '404' in str(e):
                abort(404)
            else:
                abort(422)


    
    # Create an endpoint to DELETE question using a question ID.
    @app.route('/questions/<int:id>', methods=['DELETE'])
    def delete_question(id):
  
        try:
            question = Question.query \
              .filter(Question.id == id) \
              .one_or_none()

            if question is None:
                abort(404)

            question.delete()

            return jsonify({
              'success': True,
              'deleted': id,
            })
        except Exception as e:
            if '404' in str(e):
                abort(404)
            else:
                abort(422)


#   Create an endpoint to POST a new question, 
#   which will require the question and answer text,
#   category, and difficulty score.
    @app.route("/questions", methods=['POST'])
    def add_question():
        body = request.get_json() or {}
        try:
            new_question = (body.get('question') or '').strip()
            new_answer = (body.get('answer') or '').strip()
            raw_difficulty = body.get('difficulty')
            raw_category = body.get('category')

            if not new_question or not new_answer or raw_difficulty in (None, '') or raw_category in (None, ''):
                abort(422)

            new_difficulty = int(raw_difficulty)
            new_category = int(raw_category)

            if new_difficulty < 1 or new_difficulty > 5:
                abort(422)

            question = Question(question=new_question,
                                answer=new_answer,
                                difficulty=new_difficulty,
                                category=new_category)
            question.insert()
            selection = Question.query.order_by(Question.id).all()
            current_questions = paginate_questions(request, selection)

            return jsonify({
                'success': True,
                'created': question.id,
                'question': question.format(),
                'questions': current_questions,
                'total_questions': len(selection)
            })
        except Exception as e:
            print(e)
            abort(422)


#   Create a POST endpoint to get questions based on a search term.
#   It should return any questions for whom the search term
#   is a substring of the question.
    @app.route('/search', methods=['POST'])
    def search_question():
        body = request.get_json() or {}
        search = (body.get('searchTerm') or '').strip()

        try:
            questions = Question.query \
                .order_by(Question.id) \
                .filter(Question.question.ilike('%{}%'.format(search))) \
                .all()

            questions_formatted = [
                question.format() for question in questions
            ]

            return jsonify({
                'success': True,
                'questions': questions_formatted,
                'total_questions': len(questions_formatted),
                'current_category': None,
            })
        except Exception:
            abort(422)

    # Create a GET endpoint to get questions based on category.
    @app.route("/categories/<int:id>/questions")
    def questions_by_category(id):
        category = Category.query.filter_by(id=id).one_or_none()

        if category:
            questions = Question.query \
                .filter_by(category=category.id) \
                .order_by(Question.id) \
                .all()

            paginated = paginate_questions(request, questions)

            return jsonify({
                'success': True,
                'questions': paginated,
                'total_questions': len(questions),
                'current_category': category.type
            })
        else:
            abort(400)


#   Create a POST endpoint to get questions to play the quiz.
#   This endpoint should take category and previous question parameters
#   and return a random question within the given category,
#   if provided, and that is not one of the previous questions.
    @app.route('/quizzes', methods=['POST'])
    def quiz():
        body = request.get_json() or {}
        quiz_category = body.get('quiz_category')
        previous_questions = body.get('previous_questions') or []
        try:
            if quiz_category is None or 'id' not in quiz_category:
                abort(404)

            category_id = int(quiz_category['id'])
            query = Question.query
            if category_id != 0:
                query = query.filter_by(category=category_id)

            if previous_questions:
                query = query.filter(Question.id.notin_(previous_questions))

            questions_returned = query.all()

            current_question = None
            if len(questions_returned) > 0:
                current_question = random.choice(questions_returned).format()

            return jsonify({
                'success': True,
                'question': current_question,
                'total_questions': len(questions_returned),
            })

        except Exception as e:
            print(e)
            abort(404)
    
 
# Create error handlers for all expected errors including 404 and 422.
    

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({
            "success": False,
            'error': 400,
            "message": "Bad request"
        }), 400

    @app.errorhandler(404)
    def page_not_found(error):
        return jsonify({
            "success": False,
            'error': 404,
            "message": "Page not found"
        }), 404

    @app.errorhandler(422)
    def unprocessable_recource(error):
        return jsonify({
            "success": False,
            'error': 422,
            "message": "Unprocessable"
        }), 422

    @app.errorhandler(500)
    def internal_server_error(error):
        return jsonify({
            "success": False,
            'error': 500,
            "message": "Internal server error"
        }), 500
        
    return app