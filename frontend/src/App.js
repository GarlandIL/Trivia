import React from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect } from 'react-router-dom';
import './stylesheets/App.css';
import { ToastProvider } from './components/Toast';
import Header from './components/Header';
import QuestionView from './components/QuestionView';
import FormView from './components/FormView';
import QuizView from './components/QuizView';

function App() {
  return (
    <ToastProvider>
      <Router>
        <div className="app-shell">
          <Header />
          <main className="app-main">
            <Switch>
              <Route path="/" exact component={QuestionView} />
              <Route path="/add" component={FormView} />
              <Route path="/play" component={QuizView} />
              <Redirect to="/" />
            </Switch>
          </main>
          <footer className="app-footer">
            <div className="app-footer__inner">
              <span className="font-mono app-footer__colophon">
                FOLIO TRIVIA &middot; CURATED KNOWLEDGE EDITION
              </span>
              <span className="font-mono app-footer__meta">
                FLASK REST API &times; REACT
              </span>
            </div>
          </footer>
        </div>
      </Router>
    </ToastProvider>
  );
}

export default App;
