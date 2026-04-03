import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Code2, Github, Zap, Loader2 } from 'lucide-react';
import { analyzeCode, fetchGitHubRepoCode, type ReviewResult } from '../services/gemini';
import ReviewResults from './ReviewResults';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'paste' | 'github'>('paste');
  const [code, setCode] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ReviewResult | null>(null);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    setError('');
    setResults(null);

    let codeToAnalyze = '';

    if (activeTab === 'paste') {
      if (!code.trim()) {
        setError('Please paste some code to analyze.');
        return;
      }
      codeToAnalyze = code;
    } else {
      if (!githubUrl.trim()) {
        setError('Please enter a GitHub repository URL.');
        return;
      }
      try {
        setLoading(true);
        codeToAnalyze = await fetchGitHubRepoCode(githubUrl);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch GitHub repository.');
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    try {
      const result = await analyzeCode(codeToAnalyze);
      setResults(result);
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <motion.div
        className="dashboard-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2>
          Analyze Your <span className="gradient-text">Code</span>
        </h2>
        <p>Paste your code or enter a GitHub URL to get an AI-powered senior developer review in seconds.</p>
      </motion.div>

      <motion.div
        className="input-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <div className="input-tabs">
          <button
            className={`input-tab ${activeTab === 'paste' ? 'active' : ''}`}
            onClick={() => setActiveTab('paste')}
            id="tab-paste-code"
          >
            <Code2 size={16} />
            Paste Code
          </button>
          <button
            className={`input-tab ${activeTab === 'github' ? 'active' : ''}`}
            onClick={() => setActiveTab('github')}
            id="tab-github-url"
          >
            <Github size={16} />
            GitHub URL
          </button>
        </div>

        <div className="input-body">
          <AnimatePresence mode="wait">
            {activeTab === 'paste' ? (
              <motion.div
                key="paste"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                <textarea
                  className="code-textarea"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={`// Paste your code here...\n// Supports any language: JavaScript, Python, Java, Go, Rust, C++, etc.\n\nfunction example() {\n  const data = fetchData();\n  console.log(data);\n  return data;\n}`}
                  id="code-input-textarea"
                />
              </motion.div>
            ) : (
              <motion.div
                key="github"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="url-input-group">
                  <input
                    type="url"
                    className="url-input"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/repository"
                    id="github-url-input"
                  />
                </div>
                <p style={{ color: 'var(--text-tertiary)', fontSize: '13px', marginTop: '12px' }}>
                  Enter a public GitHub repository URL. We'll analyze the main code files automatically.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="input-footer">
          <span className="char-count">
            {activeTab === 'paste'
              ? `${code.length.toLocaleString()} characters`
              : githubUrl
              ? '✓ URL entered'
              : 'Enter a URL'}
          </span>

          <motion.button
            className="btn-analyze"
            onClick={handleAnalyze}
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.03 }}
            whileTap={{ scale: loading ? 1 : 0.97 }}
            id="analyze-button"
          >
            {loading ? (
              <>
                <div className="spinner" />
                Analyzing...
              </>
            ) : (
              <>
                <Zap size={18} />
                Analyze Code
              </>
            )}
          </motion.button>
        </div>
      </motion.div>

      {error && (
        <motion.div
          className="auth-error"
          style={{ marginTop: '16px' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {error}
        </motion.div>
      )}

      <AnimatePresence>
        {loading && !results && (
          <motion.div
            className="loading-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="loading-brain">
              <Zap size={36} />
            </div>
            <div className="loading-text">AI is reviewing your code...</div>
            <div className="loading-subtext">Finding bugs, rating quality, and generating documentation</div>
            <div className="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {results && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <ReviewResults results={results} />
        </motion.div>
      )}
    </div>
  );
}
