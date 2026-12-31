import React, { useEffect, useState } from "react";

const TABS = [
  { id: "terminal", label: "Market Terminal" },
  { id: "academy", label: "Learning Academy" },
  { id: "indicators", label: "Indicators" },
  { id: "preferences", label: "Study Preferences" },
  { id: "admin", label: "Owner Access" }
];

const ACADEMY_MODULES = [
  {
    level: "Beginner",
    title: "Market Structure & Order Types",
    desc: "Learn how fictional bids, asks, market orders, and limit orders interact inside a simulated exchange.",
    duration: "25 min"
  },
  {
    level: "Beginner",
    title: "Reading Candlesticks & Volume",
    desc: "Identify open, high, low, close patterns and practice spotting momentum shifts on historical drill charts.",
    duration: "35 min"
  },
  {
    level: "Intermediate",
    title: "Position Sizing & Risk Rules",
    desc: "Explore percentage risk per trade, stop-loss placement, and drawdown control without risking real capital.",
    duration: "40 min"
  },
  {
    level: "Intermediate",
    title: "Sector Rotation Drills",
    desc: "Compare how synthetic rate decisions move semiconductors, clean energy, biotech, and logistics baskets.",
    duration: "30 min"
  },
  {
    level: "Advanced",
    title: "Volatility & Catalyst Events",
    desc: "Simulate earnings gaps, launch delays, and liquidity sweeps using scripted market news headlines.",
    duration: "45 min"
  },
  {
    level: "Advanced",
    title: "Building a Trading Journal",
    desc: "Track entry rationale, rule adherence, and post-session reflections across fictional virtual trades.",
    duration: "20 min"
  }
];

const INDICATORS = [
  {
    code: "SMA / EMA",
    title: "Moving Averages",
    desc: "Smooths simulated price action to highlight trend direction and dynamic support/resistance zones.",
    signal: "Trend Following"
  },
  {
    code: "RSI (14)",
    title: "Relative Strength Index",
    desc: "Measures recent gain-vs-loss speed on a 0-100 scale to spot stretched overbought or oversold conditions.",
    signal: "Momentum"
  },
  {
    code: "MACD",
    title: "Moving Average Convergence",
    desc: "Compares fast and slow exponential averages to visualize crossover momentum shifts.",
    signal: "Momentum / Trend"
  },
  {
    code: "BB (20,2)",
    title: "Bollinger Bands",
    desc: "Plots volatility envelopes around a 20-period average to frame squeezes and breakouts.",
    signal: "Volatility"
  },
  {
    code: "VWAP",
    title: "Volume-Weighted Average Price",
    desc: "Shows the average simulated execution price weighted by volume throughout the session.",
    signal: "Intraday Benchmark"
  },
  {
    code: "ATR (14)",
    title: "Average True Range",
    desc: "Quantifies typical bar-to-bar movement to help size virtual stop-loss buffers objectively.",
    signal: "Volatility"
  }
];

const LANGUAGES = ["English", "Hindi", "Spanish", "French", "German", "Japanese"];

function formatDuration(minutes) {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr${hrs > 1 ? "s" : ""}`;
  return `${hrs} hr ${mins} min`;
}

function LineChart({ points, positive }) {
  if (!points || points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 600;
  const height = 140;
  const pad = 8;

  const coords = points.map((p, i) => {
    const x = pad + (i / (points.length - 1)) * (width - pad * 2);
    const y = height - pad - ((p - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(" L ")}`;
  const areaPath = `${linePath} L ${width - pad},${height - pad} L ${pad},${height - pad} Z`;
  const stroke = positive ? "#22c55e" : "#ef4444";
  const fill = positive ? "rgba(34,197,94,0.16)" : "rgba(239,68,68,0.16)";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-label="Index trend chart">
      <path d={areaPath} fill={fill} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

function Sparkline({ points, positive }) {
  if (!points || points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 72;
  const height = 24;
  const pad = 2;

  const d = points
    .map((p, i) => {
      const x = pad + (i / (points.length - 1)) * (width - pad * 2);
      const y = height - pad - ((p - min) / span) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke={positive ? "#22c55e" : "#ef4444"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AdminPanel() {
  // Never pre-fill or remember admin email or OTP.
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("email"); // "email" | "otp"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [overview, setOverview] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  async function loadOverview() {
    const res = await fetch("/api/admin/overview", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setOverview(data);
      return true;
    }
    setOverview(null);
    return false;
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/session", { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (active && data.authenticated) {
            await loadOverview();
          }
        }
      } catch {
        // Ignore initial session check error
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleRequestOtp(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to request verification code.");
        return;
      }
      setInfo(data.message || "Verification code sent. It expires in 5 minutes.");
      setStep("otp");
      setOtp("");
    } catch {
      setError("Network error while requesting verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      setEmail("");
      setOtp("");
      setStep("email");
      setInfo("Owner session verified.");
      await loadOverview();
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include"
      });
      setOverview(null);
      setStep("email");
      setEmail("");
      setOtp("");
      setInfo("Signed out.");
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <section className="panel">
        <p className="panel-meta">Checking owner session...</p>
      </section>
    );
  }

  if (overview) {
    return (
      <section className="stack">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Owner Overview</h2>
              <p className="panel-meta">Signed in as {overview.ownerEmail}</p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={handleLogout} disabled={busy}>
              Sign Out
            </button>
          </div>
          <div className="notice notice-info" style={{ marginBottom: "1rem" }}>
            {overview.storageMode}
          </div>
          <div className="grid-3">
            <div className="stat-card">
              <div className="stat-label">Watchlist Tickers</div>
              <div className="stat-value">{overview.watchlistCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Simulated News</div>
              <div className="stat-value">{overview.newsCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Audit Entries</div>
              <div className="stat-value">{overview.recentAudit.length}</div>
            </div>
          </div>
          <h3 className="panel-title" style={{ marginTop: "1.1rem", marginBottom: "0.45rem" }}>
            Starter Privilege Notes
          </h3>
          <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.86rem", color: "#8fa6c6" }}>
            {overview.privileges.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h3 className="panel-title" style={{ marginTop: "1.1rem" }}>
            Recent Login Audit
          </h3>
          <div className="audit-list">
            {overview.recentAudit.length === 0 ? (
              <p className="panel-meta">No audit entries recorded yet.</p>
            ) : (
              overview.recentAudit.map((entry) => (
                <div className="audit-item" key={entry.id}>
                  <div>
                    <strong className="mono">{entry.event}</strong> — {entry.email}
                    {entry.detail ? <span className="panel-meta"> ({entry.detail})</span> : null}
                  </div>
                  <span className="panel-meta mono">{new Date(entry.at).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel" style={{ maxWidth: "560px" }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Owner-Only Admin Login</h2>
          <p className="panel-meta">
            Enter the authorized email manually to receive a 5-minute one-time verification code.
            Nothing is pre-filled or remembered.
          </p>
        </div>
      </div>

      {error ? <div className="notice notice-error" style={{ marginBottom: "0.9rem" }}>{error}</div> : null}
      {info ? <div className="notice notice-info" style={{ marginBottom: "0.9rem" }}>{info}</div> : null}

      {step === "email" ? (
        <form className="form-grid" onSubmit={handleRequestOtp} autoComplete="off">
          <div className="field">
            <label htmlFor="admin-email">Authorized Email</label>
            <input
              id="admin-email"
              name="owner-email"
              type="email"
              required
              autoComplete="off"
              placeholder="Enter authorized owner email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="btn-row">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Sending..." : "Request Email OTP"}
            </button>
          </div>
        </form>
      ) : (
        <form className="form-grid" onSubmit={handleVerifyOtp} autoComplete="off">
          <div className="field">
            <label htmlFor="admin-otp">6-Digit Verification Code</label>
            <input
              id="admin-otp"
              name="owner-otp"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoComplete="off"
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>
          <div className="btn-row">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Verifying..." : "Verify & Sign In"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => {
                setStep("email");
                setOtp("");
                setError("");
                setInfo("");
              }}
            >
              Change Email
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("terminal");
  const [market, setMarket] = useState(null);
  const [marketError, setMarketError] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState(null);

  // Local preview study preferences (not sent to server)
  const [language, setLanguage] = useState("English");
  const [studyMinutes, setStudyMinutes] = useState(60);
  const [reminderTime, setReminderTime] = useState("19:00");
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    let active = true;
    const loadMarket = async () => {
      try {
        const res = await fetch("/api/market", { cache: "no-store" });
        if (!res.ok) throw new Error("Unable to load simulated market feed.");
        const data = await res.json();
        if (active) {
          setMarket(data);
          setSelectedSymbol((current) => current || data.watchlist?.[0]?.symbol || null);
          setMarketError("");
        }
      } catch (err) {
        if (active) setMarketError(err instanceof Error ? err.message : "Failed to load market snapshot.");
      }
    };
    loadMarket();
    const refreshId = window.setInterval(loadMarket, 5000);
    return () => {
      active = false;
      window.clearInterval(refreshId);
    };
  }, []);

  const selectedCompany = market?.watchlist?.find((w) => w.symbol === selectedSymbol) || null;
  const indexPositive = (market?.index?.change ?? 0) >= 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">TM</div>
            <div>
              <h1 className="brand-title">TRADEMASTER AI</h1>
              <p className="brand-sub">Fictional Virtual Market Exchange</p>
            </div>
          </div>
          <nav className="nav-tabs" aria-label="Primary navigation">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className="disclaimer-bar">
        Educational simulation only — all tickers, prices, news, and balances are fictional. No real-money trading.
      </div>

      <main className="main-container">
        {activeTab === "terminal" && (
          <div className="grid-2">
            <div className="stack">
              <section className="panel">
                {marketError ? (
                  <div className="notice notice-error">{marketError}</div>
                ) : !market ? (
                  <p className="panel-meta">Loading fictional market snapshot...</p>
                ) : (
                  <>
                    <div className="index-header">
                      <div>
                        <span className="index-symbol">{market.index.symbol}</span>
                        <p className="index-name">{market.index.name}</p>
                        <div className="index-value">{market.index.value.toLocaleString("en-US", { minimumFractionDigits: 2 })}</div>
                      </div>
                      <span className={`index-delta ${indexPositive ? "delta-up" : "delta-down"}`}>
                        {indexPositive ? "+" : ""}
                        {market.index.change.toFixed(2)} ({indexPositive ? "+" : ""}
                        {market.index.changePct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="chart-box">
                      <LineChart points={market.index.points} positive={indexPositive} />
                    </div>
                    <div className="index-stats">
                      <div className="stat-card">
                        <div className="stat-label">Session High</div>
                        <div className="stat-value">{market.index.high.toLocaleString("en-US", { minimumFractionDigits: 2 })}</div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-label">Session Low</div>
                        <div className="stat-value">{market.index.low.toLocaleString("en-US", { minimumFractionDigits: 2 })}</div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-label">Sim Volume</div>
                        <div className="stat-value">{market.index.volumeLabel}</div>
                      </div>
                    </div>
                  </>
                )}
              </section>

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Fictional Company Watchlist</h2>
                  <span className="panel-meta">Click a row to inspect</span>
                </div>
                {!market ? (
                  <p className="panel-meta">Loading watchlist...</p>
                ) : (
                  <div className="table-wrap">
                    <table className="watchlist-table">
                      <thead>
                        <tr>
                          <th>Ticker</th>
                          <th>Sector</th>
                          <th className="num-col">Price (Sim)</th>
                          <th className="num-col">Change</th>
                          <th className="num-col">Volume</th>
                          <th>Trend</th>
                        </tr>
                      </thead>
                      <tbody>
                        {market.watchlist.map((item) => {
                          const up = item.changePct >= 0;
                          return (
                            <tr
                              key={item.symbol}
                              className={selectedSymbol === item.symbol ? "selected" : ""}
                              onClick={() => setSelectedSymbol(item.symbol)}
                            >
                              <td>
                                <span className="ticker-cell">{item.symbol}</span>
                                <span className="company-sub">{item.name}</span>
                              </td>
                              <td className="panel-meta">{item.sector}</td>
                              <td className="num-col mono">{item.price.toFixed(2)}</td>
                              <td className="num-col">
                                <span className={`index-delta ${up ? "delta-up" : "delta-down"}`}>
                                  {up ? "+" : ""}
                                  {item.changePct.toFixed(2)}%
                                </span>
                              </td>
                              <td className="num-col mono panel-meta">{item.volume}</td>
                              <td>
                                <Sparkline points={item.sparkline} positive={up} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            <div className="stack">
              {selectedCompany && (
                <section className="panel">
                  <div className="panel-header">
                    <div>
                      <span className="index-symbol">{selectedCompany.symbol}</span>
                      <h2 className="panel-title">{selectedCompany.name}</h2>
                    </div>
                    <span className={`index-delta ${selectedCompany.changePct >= 0 ? "delta-up" : "delta-down"}`}>
                      {selectedCompany.changePct >= 0 ? "+" : ""}
                      {selectedCompany.changePct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="grid-3">
                    <div className="stat-card">
                      <div className="stat-label">Sim Price</div>
                      <div className="stat-value">{selectedCompany.price.toFixed(2)}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">Sector</div>
                      <div className="stat-value" style={{ fontFamily: "inherit", fontSize: "0.84rem" }}>
                        {selectedCompany.sector}
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">Sim Cap</div>
                      <div className="stat-value">{selectedCompany.marketCap}</div>
                    </div>
                  </div>
                </section>
              )}

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Simulated Market News</h2>
                  <span className="panel-meta">Educational drills</span>
                </div>
                {!market ? (
                  <p className="panel-meta">Loading simulated headlines...</p>
                ) : (
                  <div className="news-list">
                    {market.news.map((item) => {
                      const impactClass =
                        item.impact === "Bullish"
                          ? "delta-up"
                          : item.impact === "Bearish"
                            ? "delta-down"
                            : "delta-flat";
                      return (
                        <article className="news-item" key={item.id}>
                          <div className="news-meta">
                            <span className="news-tag">{item.tag}</span>
                            <span className={`index-delta ${impactClass}`} style={{ fontSize: "0.68rem", padding: "0.1rem 0.4rem" }}>
                              {item.impact}
                            </span>
                            <span className="news-time">{item.time}</span>
                          </div>
                          <h3 className="news-headline">{item.headline}</h3>
                          <p className="news-summary">{item.summary}</p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === "academy" && (
          <section className="stack">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Learning Academy (Preview)</h2>
                  <p className="panel-meta">
                    Structured curriculum preview covering simulated market concepts, risk management, and journaling.
                  </p>
                </div>
              </div>
              <div className="grid-auto">
                {ACADEMY_MODULES.map((mod) => (
                  <article className="panel" style={{ background: "var(--bg-panel)" }} key={mod.title}>
                    <h3 className="card-title">{mod.title}</h3>
                    <p className="card-desc">{mod.desc}</p>
                    <div className="card-foot">
                      <span className="accent-text">{mod.level}</span>
                      <span className="mono">{mod.duration}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "indicators" && (
          <section className="stack">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Trading Indicators Reference (Preview)</h2>
                  <p className="panel-meta">
                    Educational overview of common technical indicators applied to fictional virtual charts.
                  </p>
                </div>
              </div>
              <div className="grid-auto">
                {INDICATORS.map((ind) => (
                  <article className="panel" style={{ background: "var(--bg-panel)" }} key={ind.code}>
                    <span className="index-symbol mono">{ind.code}</span>
                    <h3 className="card-title" style={{ marginTop: "0.25rem" }}>{ind.title}</h3>
                    <p className="card-desc">{ind.desc}</p>
                    <div className="card-foot">
                      <span>Category</span>
                      <span className="accent-text">{ind.signal}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "preferences" && (
          <section className="panel" style={{ maxWidth: "600px" }}>
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Study Preferences (Local Preview)</h2>
                <p className="panel-meta">
                  Configure your language, daily study duration (30 minutes to 7 hours), and reminder time.
                  Preferences are preview-only and stay in this browser session.
                </p>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pref-lang">Preferred Language</label>
                <select
                  id="pref-lang"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setPrefsSaved(false);
                  }}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="pref-duration">
                  Daily Study Duration: <strong className="accent-text mono">{formatDuration(studyMinutes)}</strong>
                </label>
                <input
                  id="pref-duration"
                  type="range"
                  min={30}
                  max={420}
                  step={15}
                  value={studyMinutes}
                  onChange={(e) => {
                    setStudyMinutes(Number(e.target.value));
                    setPrefsSaved(false);
                  }}
                />
                <span className="panel-meta">Range: 30 minutes to 7 hours</span>
              </div>

              <div className="field">
                <label htmlFor="pref-time">Daily Reminder Time</label>
                <input
                  id="pref-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => {
                    setReminderTime(e.target.value);
                    setPrefsSaved(false);
                  }}
                />
              </div>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setPrefsSaved(true)}
                >
                  Preview Schedule
                </button>
              </div>

              {prefsSaved && (
                <div className="notice notice-success">
                  Local preview set: {language}, {formatDuration(studyMinutes)} daily at {reminderTime}.
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "admin" && <AdminPanel />}
      </main>

      <footer className="footer">
        TRADEMASTER AI Starter — Fictional educational market exchange. No real-money deposits, withdrawals, or trading.
      </footer>
    </div>
  );
}
