import { useState, useMemo, useCallback, useEffect } from "react";
import "./App.css";




// ─── Toast Component ──────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);
  return <div className={`toast ${type}`}>{message}</div>;
}

export default function App() {
  // ─── Core State ───────────────────────────────────────
  const [currentAccount, setCurrentAccount] = useState(null);
  const [sorted, setSorted] = useState(false);
  const [authTab, setAuthTab] = useState("login"); // "login" | "register"
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Registration success state
  const [regSuccess, setRegSuccess] = useState(null); // { owner, username }

  // ─── Form State ───────────────────────────────────────
  const [loginUser, setLoginUser] = useState("");
  const [loginPin, setLoginPin] = useState("");

  const [regName, setRegName] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regDeposit, setRegDeposit] = useState("");

  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [closeUser, setCloseUser] = useState("");
  const [closePin, setClosePin] = useState("");

  // ─── Toast Helper ─────────────────────────────────────
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  // ─── Refresh account from DB ──────────────────────────
  const refreshAccount = useCallback(async (username) => {
    try {
      const res = await fetch(`/api/account/${username}`);
      if (res.ok) {
        const acc = await res.json();
        setCurrentAccount(acc);
      }
    } catch (err) {
      console.error("Refresh failed:", err);
    }
  }, []);

  // ─── GET AI SUMMARY ──────────────────────────────────
  const generateSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: currentAccount.username }),
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        showToast("Financial summary generated! 📊");
      } else {
        const err = await res.json();
        showToast(err.message || "Failed to generate summary", "error");
      }
    } catch (err) {
      showToast("Error generating summary", "error");
    } finally {
      setSummaryLoading(false);
    }
  };

  // ─── LOGIN ────────────────────────────────────────────
  const handleLogin = async (usernameOverride, pinOverride) => {
    const u = usernameOverride || loginUser;
    const p = pinOverride || loginPin;
    if (!u || !p) return;
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, pin: p }),
      });
      if (res.ok) {
        const acc = await res.json();
        setCurrentAccount(acc);
        setLoginUser("");
        setLoginPin("");
        setSorted(false);
        showToast(`Welcome back, ${acc.owner.split(" ")[0]}! 🎉`);
      } else {
        const err = await res.json();
        showToast(err.message || "Login failed", "error");
      }
    } catch {
      showToast("Connection error — is the server running?", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── REGISTER ─────────────────────────────────────────
  const handleRegister = async () => {
    if (!regName || !regPin) return;
    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: regName,
          pin: regPin,
          initialDeposit: regDeposit,
        }),
      });
      if (res.ok) {
        const acc = await res.json();
        setRegSuccess({ owner: acc.owner, username: acc.username, pin: regPin });
        showToast(`Account created — your username is @${acc.username}`);
        setRegName("");
        setRegPin("");
        setRegDeposit("");
      } else {
        const err = await res.json();
        showToast(err.message || "Registration failed", "error");
      }
    } catch {
      showToast("Connection error", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── TRANSFER (ACID) ─────────────────────────────────
  const transferMoney = async () => {
    const amount = Number(transferAmount);
    if (amount <= 0 || !transferTo) return;
    setLoading(true);
    try {
      const res = await fetch("/api/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromUsername: currentAccount.username,
          toUsername: transferTo,
          amount,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setCurrentAccount(updated);
        setTransferTo("");
        setTransferAmount("");
        showToast(`₹${amount} sent to @${transferTo} ✓`);
      } else {
        const err = await res.json();
        showToast(err.message || "Transfer failed", "error");
      }
    } catch {
      showToast("Transfer error", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── LOAN ─────────────────────────────────────────────
  const requestLoan = async () => {
    const amount = Number(loanAmount);
    if (amount <= 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/loan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: currentAccount.username, amount }),
      });
      if (res.ok) {
        const updated = await res.json();
        setCurrentAccount(updated);
        setLoanAmount("");
        showToast(`Loan of ₹${amount} approved! 💰`);
      } else {
        const err = await res.json();
        showToast(err.message || "Loan rejected", "error");
      }
    } catch {
      showToast("Loan error", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── CLOSE ACCOUNT ────────────────────────────────────
  const closeAccount = async () => {
    if (!closeUser || !closePin) return;
    setLoading(true);
    try {
      const res = await fetch("/api/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: closeUser, pin: closePin }),
      });
      if (res.ok) {
        setCurrentAccount(null);
        setCloseUser("");
        setClosePin("");
        showToast("Account closed permanently.");
      } else {
        const err = await res.json();
        showToast(err.message || "Could not close account", "error");
      }
    } catch {
      showToast("Close error", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── Computed Values ──────────────────────────────────
  const balance = useMemo(() => {
    if (!currentAccount) return 0;
    return currentAccount.movements.reduce((s, m) => s + m, 0);
  }, [currentAccount]);

  const incomes = currentAccount?.movements.filter(m => m > 0).reduce((a, b) => a + b, 0) || 0;
  const out = Math.abs(currentAccount?.movements.filter(m => m < 0).reduce((a, b) => a + b, 0) || 0);
  const interest = currentAccount?.movements
    .filter(m => m > 0)
    .map(d => (d * currentAccount.interestRate) / 100)
    .filter(i => i >= 1)
    .reduce((a, b) => a + b, 0) || 0;

  const movements = currentAccount
    ? sorted
      ? [...currentAccount.movements].sort((a, b) => a - b)
      : currentAccount.movements
    : [];

  // ═══════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════

  // ─── LANDING PAGE (NOT LOGGED IN) ─────────────────────
  if (!currentAccount) {
    return (
      <>
        <div className="bg-mesh" />
        <div className="landing-container fade-in">
          {/* Navbar */}
          <nav className="landing-nav">
            <div className="brand">
              <div className="brand-icon">🏦</div>
              <span className="brand-name">Personal Bank</span>
            </div>
          </nav>

          {/* Body */}
          <div className="landing-body">
            {/* Hero Left */}
            <section className="hero-section">
              <h1>
                Banking That<br />
                <span className="gradient-text">Defies Gravity</span>
              </h1>
              <p>
                Experience next-gen money management with ACID-safe transactions,
                instant loans, and a real-time dynamic ledger — all powered by
                MongoDB Atlas.
              </p>

              <div className="features-grid">
                <div className="feature-card">
                  <div className="feature-icon" style={{ background: 'var(--gradient-violet)' }}>🔐</div>
                  <h3>ACID Transactions</h3>
                  <p>Every transfer is atomic — both sides commit or neither does.</p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon" style={{ background: 'var(--gradient-green)' }}>⚡</div>
                  <h3>Instant Loans</h3>
                  <p>Smart eligibility check — approved in milliseconds.</p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon" style={{ background: 'var(--gradient-blue)' }}>📊</div>
                  <h3>Dynamic Ledger</h3>
                  <p>Real-time movements with sort, filter, and summary stats.</p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon" style={{ background: 'var(--gradient-amber)' }}>🛡️</div>
                  <h3>Secure Accounts</h3>
                  <p>PIN-protected accounts with MongoDB-backed persistence.</p>
                </div>
              </div>
            </section>

            {/* Auth Right */}
            <div className="auth-panel">
              {/* Tabs */}
              <div className="auth-tabs">
                <button
                  className={`auth-tab ${authTab === "login" ? "active" : ""}`}
                  onClick={() => { setAuthTab("login"); setRegSuccess(null); }}
                >
                  Sign In
                </button>
                <button
                  className={`auth-tab ${authTab === "register" ? "active" : ""}`}
                  onClick={() => { setAuthTab("register"); setRegSuccess(null); }}
                >
                  Create Account
                </button>
              </div>

              <div className="glass">
                {/* ─── LOGIN FORM ─── */}
                {authTab === "login" && (
                  <div className="auth-form fade-in">
                    <h2>Welcome Back</h2>
                    <p className="subtitle">Enter your credentials to access your dashboard</p>

                    <div className="input-group">
                      <label>Username</label>
                      <input
                        id="login-username"
                        value={loginUser}
                        onChange={e => setLoginUser(e.target.value)}
                        placeholder="e.g. sk"
                        onKeyDown={e => e.key === "Enter" && handleLogin()}
                      />
                    </div>

                    <div className="input-group">
                      <label>PIN</label>
                      <input
                        id="login-pin"
                        type="password"
                        value={loginPin}
                        onChange={e => setLoginPin(e.target.value)}
                        placeholder="4-digit PIN"
                        maxLength={4}
                        onKeyDown={e => e.key === "Enter" && handleLogin()}
                      />
                    </div>

                    <button
                      id="btn-login"
                      className="btn-primary"
                      onClick={() => handleLogin()}
                      disabled={loading}
                    >
                      {loading ? <span className="spinner" /> : "Sign In →"}
                    </button>
                  </div>
                )}

                {/* ─── REGISTER FORM ─── */}
                {authTab === "register" && !regSuccess && (
                  <div className="auth-form fade-in">
                    <h2>Create Account</h2>
                    <p className="subtitle">Open your Personal Bank account in seconds</p>

                    <div className="input-group">
                      <label>Full Name</label>
                      <input
                        id="reg-name"
                        value={regName}
                        onChange={e => setRegName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                      />
                    </div>

                    <div className="input-group">
                      <label>4-Digit PIN</label>
                      <input
                        id="reg-pin"
                        type="password"
                        value={regPin}
                        onChange={e => setRegPin(e.target.value)}
                        placeholder="e.g. 5555"
                        maxLength={4}
                      />
                    </div>

                    <div className="input-group">
                      <label>Initial Deposit (optional)</label>
                      <input
                        id="reg-deposit"
                        type="number"
                        value={regDeposit}
                        onChange={e => setRegDeposit(e.target.value)}
                        placeholder="₹0"
                      />
                    </div>

                    <button
                      id="btn-register"
                      className="btn-primary"
                      onClick={handleRegister}
                      disabled={loading}
                    >
                      {loading ? <span className="spinner" /> : "Create Account →"}
                    </button>
                  </div>
                )}

                {/* ─── REGISTER SUCCESS ─── */}
                {authTab === "register" && regSuccess && (
                  <div className="success-card fade-in">
                    <div className="success-icon">✓</div>
                    <h2>Account Created!</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                      Welcome, {regSuccess.owner}
                    </p>
                    <div className="username-display">@{regSuccess.username}</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                      This is your unique login username — remember it!
                    </p>
                    <button
                      className="btn-primary"
                      onClick={() => {
                        handleLogin(regSuccess.username, regSuccess.pin);
                        setRegSuccess(null);
                      }}
                    >
                      Login Now →
                    </button>
                    <br />
                    <button
                      className="btn-secondary"
                      style={{ marginTop: '0.75rem' }}
                      onClick={() => {
                        setAuthTab("login");
                        setLoginUser(regSuccess.username);
                        setRegSuccess(null);
                      }}
                    >
                      Go to Sign In
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </>
    );
  }

  // ─── DASHBOARD (LOGGED IN) ────────────────────────────
  return (
    <>
      <div className="bg-mesh" />
      <div className="dashboard-container fade-in">
        {/* Top Bar */}
        <div className="topbar">
          <div className="welcome">
            <h2>Welcome back, {currentAccount.owner.split(" ")[0]} 👋</h2>
            <p>Here is your account overview for today</p>
          </div>
          <div className="topbar-actions">
            <button
              className="btn-icon"
              title="Refresh from database"
              onClick={() => refreshAccount(currentAccount.username)}
            >
              🔄
            </button>
            <button
              className="btn-logout"
              onClick={() => setCurrentAccount(null)}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Balance Card */}
        <div className="glass balance-card">
          <div>
            <div className="balance-label">Total Balance</div>
            <div className="balance-amount">
              <span className="currency">₹</span>
              {balance.toLocaleString("en-IN")}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="balance-label">Account</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>@{currentAccount.username}</div>
            <div className="balance-date">{new Date().toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="dashboard-grid">
          {/* Movements */}
          <div className="glass movements-panel">
            <div className="movements-header">
              <h3>Transaction History</h3>
              <button
                className={`btn-sort ${sorted ? "active" : ""}`}
                onClick={() => setSorted(!sorted)}
              >
                {sorted ? "↕ Sorted" : "↕ Sort"}
              </button>
            </div>

            {movements.length === 0 && (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                No transactions yet
              </p>
            )}

            {movements.map((mov, i) => (
              <div key={i} className="movement-row">
                <span className={`movement-badge ${mov > 0 ? "badge-deposit" : "badge-withdrawal"}`}>
                  {mov > 0 ? "↗ Deposit" : "↙ Withdrawal"}
                </span>
                <span className={`movement-amount ${mov > 0 ? "positive" : "negative"}`}>
                  {mov > 0 ? "+" : ""}₹{Math.abs(mov).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          {/* Operations */}
          <div className="operations-panel">
            {/* Transfer */}
            <div className="op-card transfer">
              <h3>💸 Transfer Money</h3>
              <div className="op-inputs">
                <input
                  id="transfer-to"
                  value={transferTo}
                  onChange={e => setTransferTo(e.target.value)}
                  placeholder="Username"
                />
                <input
                  id="transfer-amount"
                  type="number"
                  value={transferAmount}
                  onChange={e => setTransferAmount(e.target.value)}
                  placeholder="Amount"
                />
                <button className="btn-op amber" onClick={transferMoney} disabled={loading}>
                  →
                </button>
              </div>
            </div>

            {/* Loan */}
            <div className="op-card loan">
              <h3>🏦 Request Loan</h3>
              <div className="op-inputs">
                <input
                  id="loan-amount"
                  type="number"
                  value={loanAmount}
                  onChange={e => setLoanAmount(e.target.value)}
                  placeholder="Amount"
                />
                <button className="btn-op green" onClick={requestLoan} disabled={loading}>
                  →
                </button>
              </div>
            </div>

            {/* Close */}
            <div className="op-card close">
              <h3>🔒 Close Account</h3>
              <div className="op-inputs">
                <input
                  id="close-user"
                  value={closeUser}
                  onChange={e => setCloseUser(e.target.value)}
                  placeholder="Username"
                />
                <input
                  id="close-pin"
                  type="password"
                  value={closePin}
                  onChange={e => setClosePin(e.target.value)}
                  placeholder="PIN"
                  maxLength={4}
                />
                <button className="btn-op rose" onClick={closeAccount} disabled={loading}>
                  →
                </button>
              </div>
            </div>

            {/* AI Summary */}
            <div className="op-card ai-summary">
              <h3>🤖 AI Summary</h3>
              <div className="op-inputs">
                <button 
                  className="btn-op purple" 
                  onClick={generateSummary} 
                  disabled={summaryLoading}
                  style={{ width: '100%' }}
                >
                  {summaryLoading ? <span className="spinner" style={{ display: 'inline-block' }} /> : "Generate Report →"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Bar */}
        <div className="glass summary-bar">
          <div className="summary-item">
            <span className="summary-dot dot-green" />
            <span className="summary-label">In</span>
            <span className="summary-value green">₹{incomes.toLocaleString("en-IN")}</span>
          </div>
          <div className="summary-item">
            <span className="summary-dot dot-rose" />
            <span className="summary-label">Out</span>
            <span className="summary-value rose">₹{out.toLocaleString("en-IN")}</span>
          </div>
          <div className="summary-item">
            <span className="summary-dot dot-blue" />
            <span className="summary-label">Interest</span>
            <span className="summary-value blue">₹{interest.toFixed(2)}</span>
          </div>
        </div>

        {/* AI Summary Modal */}
        {summary && (
          <div className="modal-overlay" onClick={() => setSummary(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{summary.header}</h2>
                <button className="modal-close" onClick={() => setSummary(null)}>✕</button>
              </div>
              
              <div className="modal-body">
                {/* Key Metrics */}
                <div className="summary-metrics">
                  <div className="metric-card">
                    <div className="metric-label">Total Balance</div>
                    <div className="metric-value balance">{summary.balance}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Total Income</div>
                    <div className="metric-value income">{summary.income}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Total Expenses</div>
                    <div className="metric-value expense">{summary.expenses}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Interest Earned</div>
                    <div className="metric-value interest">{summary.interest}</div>
                  </div>
                </div>

                {/* Insights */}
                <div className="insights-section">
                  <h3>📊 Key Insights</h3>
                  <ul className="insights-list">
                    {summary.insights.map((insight, i) => (
                      <li key={i} className="insight-item">{insight}</li>
                    ))}
                  </ul>
                </div>

                {/* Recommendation */}
                <div className="recommendation-section">
                  <h3>💡 Recommendation</h3>
                  <p className="recommendation-text">{summary.recommendation}</p>
                </div>

                {/* Generated At */}
                <div className="generated-time">
                  Generated on: {summary.generatedAt}
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn-primary" onClick={() => setSummary(null)}>
                  Close Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}