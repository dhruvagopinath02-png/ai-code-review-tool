import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bug, Lightbulb, FileText, AlertTriangle, AlertCircle, Info, Wrench, CheckCircle } from 'lucide-react';
import type { ReviewResult } from '../services/gemini';
import ReactMarkdown from 'react-markdown';

interface ReviewResultsProps {
  results: ReviewResult;
}

export default function ReviewResults({ results }: ReviewResultsProps) {
  const [activeResultTab, setActiveResultTab] = useState<'bugs' | 'improvements' | 'docs'>('bugs');

  const getGradeClass = (grade: string) => {
    const letter = grade.charAt(0).toUpperCase();
    if (letter === 'A') return 'grade-a';
    if (letter === 'B') return 'grade-b';
    if (letter === 'C') return 'grade-c';
    return 'grade-d';
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertCircle size={14} />;
      case 'warning': return <AlertTriangle size={14} />;
      default: return <Info size={14} />;
    }
  };

  const criticalCount = results.bugs.filter(b => b.severity === 'critical').length;
  const warningCount = results.bugs.filter(b => b.severity === 'warning').length;
  const infoCount = results.bugs.filter(b => b.severity === 'info').length;

  return (
    <div className="results-section">
      <div className="results-header">
        <h3>Review Results</h3>
      </div>

      {/* Rating Card */}
      <motion.div
        className="rating-card"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className={`rating-grade ${getGradeClass(results.overallRating)}`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
        >
          {results.overallRating}
        </motion.div>
        <div className="rating-info">
          <h4>Code Quality Score: {results.ratingScore}/100</h4>
          <p>{results.summary}</p>
          <div className="rating-score-bar">
            <motion.div
              className="rating-score-fill"
              initial={{ width: 0 }}
              animate={{ width: `${results.ratingScore}%` }}
              transition={{ delay: 0.5, duration: 1.2, ease: [0.4, 0, 0.2, 1] }}
            />
          </div>
        </div>
      </motion.div>

      {/* Stats Bar */}
      <div className="stats-bar">
        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="stat-icon red"><Bug size={20} /></div>
          <div className="stat-info">
            <label>Critical Bugs</label>
            <div className="stat-value">{criticalCount}</div>
          </div>
        </motion.div>
        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="stat-icon yellow"><AlertTriangle size={20} /></div>
          <div className="stat-info">
            <label>Warnings</label>
            <div className="stat-value">{warningCount}</div>
          </div>
        </motion.div>
        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <div className="stat-icon blue"><Info size={20} /></div>
          <div className="stat-info">
            <label>Info</label>
            <div className="stat-value">{infoCount}</div>
          </div>
        </motion.div>
        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <div className="stat-icon green"><Lightbulb size={20} /></div>
          <div className="stat-info">
            <label>Improvements</label>
            <div className="stat-value">{results.improvements.length}</div>
          </div>
        </motion.div>
      </div>

      {/* Result Tabs */}
      <div className="result-tabs">
        <button
          className={`result-tab ${activeResultTab === 'bugs' ? 'active' : ''}`}
          onClick={() => setActiveResultTab('bugs')}
          id="result-tab-bugs"
        >
          <Bug size={16} />
          Bugs & Fixes
          {results.bugs.length > 0 && (
            <span className={`badge ${criticalCount > 0 ? 'badge-critical' : 'badge-warning'}`}>
              {results.bugs.length}
            </span>
          )}
        </button>
        <button
          className={`result-tab ${activeResultTab === 'improvements' ? 'active' : ''}`}
          onClick={() => setActiveResultTab('improvements')}
          id="result-tab-improvements"
        >
          <Lightbulb size={16} />
          Improvements
          {results.improvements.length > 0 && (
            <span className="badge badge-info">{results.improvements.length}</span>
          )}
        </button>
        <button
          className={`result-tab ${activeResultTab === 'docs' ? 'active' : ''}`}
          onClick={() => setActiveResultTab('docs')}
          id="result-tab-docs"
        >
          <FileText size={16} />
          Documentation
        </button>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeResultTab === 'bugs' && (
          <motion.div
            key="bugs"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {results.bugs.length === 0 ? (
              <div className="empty-results">
                <CheckCircle size={48} />
                <p>No bugs found! Your code looks clean.</p>
              </div>
            ) : (
              results.bugs.map((bug, index) => (
                <motion.div
                  key={index}
                  className="issue-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="issue-header">
                    <span className={`issue-severity severity-${bug.severity}`}>
                      {getSeverityIcon(bug.severity)}
                      {' '}{bug.severity}
                    </span>
                    <span className="issue-title">{bug.title}</span>
                  </div>
                  <p className="issue-description">{bug.description}</p>
                  {bug.fix && (
                    <div className="issue-fix">
                      <div className="issue-fix-label">
                        <Wrench size={12} /> Suggested Fix
                      </div>
                      <pre>{bug.fix}</pre>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </motion.div>
        )}

        {activeResultTab === 'improvements' && (
          <motion.div
            key="improvements"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {results.improvements.length === 0 ? (
              <div className="empty-results">
                <CheckCircle size={48} />
                <p>No improvements suggested. Great code!</p>
              </div>
            ) : (
              results.improvements.map((item, index) => (
                <motion.div
                  key={index}
                  className="issue-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="issue-header">
                    <span className="issue-severity severity-info">
                      <Lightbulb size={14} /> suggestion
                    </span>
                    <span className="issue-title">{item.title}</span>
                  </div>
                  <p className="issue-description">{item.description}</p>
                  {item.suggestion && (
                    <div className="issue-fix">
                      <div className="issue-fix-label">
                        <Wrench size={12} /> Suggested Approach
                      </div>
                      <pre>{item.suggestion}</pre>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </motion.div>
        )}

        {activeResultTab === 'docs' && (
          <motion.div
            key="docs"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="documentation-card">
              <ReactMarkdown>{results.documentation}</ReactMarkdown>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
