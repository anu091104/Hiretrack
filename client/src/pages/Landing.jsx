import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BellRing,
  Bookmark,
  CalendarClock,
  ChevronDown,
  Columns3,
  FileCode2,
  LayoutDashboard,
  Lock,
  Mail,
  MousePointer2,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  SunMoon,
  Users,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Logo, LogoMark, ThemeToggle } from '../components/ui';
import { STATUSES } from '../utils/constants';
import { parseQuickAdd } from '../utils/format';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Shown in the strip under the hero, styled like a row of logos.
const STAGE_MARKS = [
  { icon: Bookmark, label: 'Wishlist' },
  { icon: Send, label: 'Applied' },
  { icon: FileCode2, label: 'Assessment' },
  { icon: Users, label: 'Interview' },
  { icon: Award, label: 'Offer' },
  { icon: CalendarClock, label: 'Deadlines' },
  { icon: Columns3, label: 'Pipeline' },
  { icon: Search, label: 'Search' },
];

const AUDIENCES = [
  {
    icon: Users,
    title: 'Final-year students',
    text: 'Campus drives, off-campus forms and referral links all land in one list, so nothing slips between the placement portal and your inbox.',
  },
  {
    icon: Send,
    title: 'Off-campus applicants',
    text: 'Applying to thirty startups at once? Sort by deadline each morning and see exactly which online assessments are still waiting on you.',
  },
  {
    icon: LayoutDashboard,
    title: 'Interns hunting for a PPO',
    text: 'Keep notes on every interview round and recruiter, then check your response rate to see which kind of role is actually replying.',
  },
  {
    icon: Award,
    title: 'Career switchers',
    text: 'Track roles across new fields side by side, with job links, stipends and work mode recorded the moment you apply.',
  },
];

const FAQS = [
  {
    q: 'Is HireTrack free to use?',
    a: 'Yes. Create an account with your email and start adding applications straight away. There is no paid plan.',
  },
  {
    q: 'Who can see my applications?',
    a: 'Only you. Every record is tied to your account, and the API refuses requests for anyone else’s data. Passwords are stored as salted hashes, never as plain text.',
  },
  {
    q: 'What does the response rate measure?',
    a: 'The share of applications you have actually sent that got any reply: an assessment, an interview, an offer or a rejection. Wishlist items are not counted.',
  },
  {
    q: 'Can I use it on my phone?',
    a: 'Yes. The layout adapts to small screens, and each card on the board has a “Move to” menu, since drag and drop does not work on touch screens.',
  },
  {
    q: 'Can I export my data?',
    a: 'Not yet. CSV export is the next feature on the list.',
  },
];

function useApiStatus() {
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    let alive = true;
    api
      .get('/health')
      .then((r) => alive && setStatus(r.data.db === 'connected' ? 'ok' : 'degraded'))
      .catch(() => alive && setStatus('down'));
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [quickText, setQuickText] = useState('');
  const [quickStatus, setQuickStatus] = useState('wishlist');
  const [email, setEmail] = useState('');
  const carouselRef = useRef(null);
  const apiStatus = useApiStatus();

  const startPath = isAuthenticated ? '/app' : '/register';

  // Hero input: "Role at Company" -> opens the new-application form prefilled.
  const openForm = (quickAdd) => {
    const target = '/app/applications';
    if (isAuthenticated) navigate(target, { state: { quickAdd } });
    else navigate('/register', { state: { from: { pathname: target }, quickAdd } });
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    openForm({ ...parseQuickAdd(quickText), status: quickStatus });
  };

  const handleSignup = (e) => {
    e.preventDefault();
    navigate(startPath, { state: { email: email.trim() } });
  };

  const scrollCarousel = (dir) => {
    const el = carouselRef.current;
    if (el) el.scrollBy({ left: dir * (el.clientWidth * 0.6), behavior: 'smooth' });
  };

  return (
    <div className="landing">
      <div className="lp-frame">
        {/* ---------- Hero ---------- */}
        <header className="lp-hero">
          <div className="announce">
            <span>New: the pipeline board is live — move applications between stages without a spreadsheet.</span>
            <Link to={isAuthenticated ? '/app/board' : '/register'} className="announce-link">
              Start tracking <ArrowRight size={13} />
            </Link>
          </div>

          <nav className="lp-nav" aria-label="Main">
            <Logo />
            <div className="lp-links">
              <a href="#features">
                Product <ChevronDown size={13} />
              </a>
              <a href="#features">Features</a>
              <a href="#preview">Inside the app</a>
              <a href="#audience">Use cases</a>
              <a href="#faq">FAQ</a>
            </div>
            <div className="lp-actions">
              <ThemeToggle />
              <Link to={isAuthenticated ? '/app' : '/login'} className="btn btn-primary btn-sm">
                {isAuthenticated ? 'Dashboard' : 'Login'}
              </Link>
            </div>
          </nav>

          <div className="lp-hero-body">
            <h1>
              Track Applications Faster, <br />
              Not Just Spreadsheets
            </h1>
            <p className="lp-hero-sub">
              Turn scattered job links and inbox threads into one clear pipeline — deadlines, interviews and offers in
              one place, no messy setup.
            </p>

            <form className="composer" onSubmit={handleQuickAdd}>
              <div className="composer-top">
                <label className="composer-chip">
                  <span className="composer-dot" aria-hidden="true" />
                  <span className="sr-only">Add to stage</span>
                  <select value={quickStatus} onChange={(e) => setQuickStatus(e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} aria-hidden="true" />
                </label>
              </div>
              <div className="composer-input">
                <label htmlFor="quick-add" className="sr-only">
                  Role and company
                </label>
                <textarea
                  id="quick-add"
                  rows={2}
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  placeholder="Software Developer Intern at Nimbus Labs"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) handleQuickAdd(e);
                  }}
                />
                <div className="composer-bottom">
                  <button
                    type="button"
                    className="composer-plus"
                    onClick={() => openForm({ status: quickStatus })}
                    aria-label="Open the full form"
                    title="Open the full form"
                  >
                    <Plus size={15} />
                  </button>
                  <div className="composer-right">
                    <span className="composer-hint">Role at Company</span>
                    <button type="submit" className="composer-send" aria-label="Add application">
                      <ArrowUp size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          <div className="lp-marks">
            <p>Built for every stage of a placement season</p>
            <ul>
              {STAGE_MARKS.map(({ icon: Icon, label }) => (
                <li key={label}>
                  <Icon size={18} strokeWidth={2.2} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </header>

        {/* ---------- Features ---------- */}
        <section className="lp-section" id="features">
          <div className="lp-head">
            <span className="pill-label">Features</span>
            <h2>
              Everything You Need To
              <br />
              Run Your Job Hunt
            </h2>
            <p>One workspace for every role you are chasing — added in seconds, sorted by urgency, private to you.</p>
          </div>

          <div className="feat-grid">
            <article className="feat feat-lg">
              <h3>Quick Add</h3>
              <p>
                Type a role and company in plain words. HireTrack fills in the form and stamps the date you applied.
              </p>
              <div className="feat-visual">
                <div className="fv-ghost fv-ghost-l" />
                <div className="fv-ghost fv-ghost-r" />
                <div className="fv-window">
                  <div className="fv-bar" />
                  <div className="fv-rows">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
                <div className="fv-building">
                  <span className="fv-orb" />
                  Adding Backend Intern at Quanta Pay…
                  <span className="fv-spin" />
                </div>
              </div>
            </article>

            <article className="feat feat-lg feat-lit">
              <h3>Pipeline Board</h3>
              <p>Six columns from wishlist to offer. Drag a card forward and its status is saved instantly.</p>
              <div className="feat-visual">
                <div className="fv-board">
                  {['Applied', 'Interview', 'Offer'].map((col, i) => (
                    <div key={col} className="fv-col">
                      <span>{col}</span>
                      <i />
                      {i < 2 && <i />}
                      {i === 0 && <i />}
                    </div>
                  ))}
                  <div className="fv-drag">
                    <b>Nimbus Labs</b>
                    <small>SDE Intern</small>
                    <MousePointer2 size={14} className="fv-cursor" />
                  </div>
                </div>
                <div className="fv-toolbar">
                  <span>
                    <Columns3 size={13} />
                  </span>
                  <span>
                    <Search size={13} />
                  </span>
                  <span className="on">
                    <Plus size={13} />
                  </span>
                  <span>
                    <BellRing size={13} />
                  </span>
                </div>
              </div>
            </article>

            <article className="feat">
              <h3>Deadline Radar</h3>
              <p>Everything due in the next seven days, closest first.</p>
              <div className="feat-visual feat-visual-sm">
                <div className="fv-list">
                  <div>
                    <b>Pixelforge</b>
                    <em className="hot">Tomorrow</em>
                  </div>
                  <div>
                    <b>Orbit Analytics</b>
                    <em>in 4 days</em>
                  </div>
                  <div className="dim">
                    <b>Lumen Health</b>
                    <em>in 6 days</em>
                  </div>
                </div>
              </div>
            </article>

            <article className="feat">
              <h3>Live Dashboard</h3>
              <p>Totals, active roles and your response rate, worked out from your own data.</p>
              <div className="feat-visual feat-visual-sm">
                <div className="fv-nodes">
                  <span className="n n1" />
                  <span className="n n2">
                    <LayoutDashboard size={14} />
                  </span>
                  <span className="n n3" />
                  <span className="n n4" />
                  <span className="n n5" />
                  <svg viewBox="0 0 200 110" aria-hidden="true">
                    <path d="M40 30 H100 V55" />
                    <path d="M160 30 H100" />
                    <path d="M100 55 V80 H40" />
                    <path d="M100 80 H160" />
                  </svg>
                </div>
              </div>
            </article>

            <article className="feat feat-lit">
              <h3>Private By Default</h3>
              <p>Every record belongs to one account, behind a signed session.</p>
              <div className="feat-visual feat-visual-sm">
                <div className="fv-secure">
                  <span className="fv-url">yourname@hiretrack</span>
                  <span className="fv-line" />
                  <span className="fv-lock">
                    <Lock size={13} /> Signed in
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ---------- App preview ---------- */}
        <section className="lp-section" id="preview">
          <div className="lp-head">
            <span className="pill-label">Inside the app</span>
            <h2 className="lp-h2-lg">
              Plan With Precision,
              <br />
              Apply With Confidence
            </h2>
          </div>

          <div className="stage">
            <div className="window" aria-hidden="true">
              <div className="win-chrome">
                <i />
                <i />
                <i />
              </div>
              <div className="win-top">
                <span className="win-brand">
                  <LogoMark /> HireTrack
                </span>
                <span className="win-menu">
                  <b>Dashboard</b>
                  <b className="on">Board</b>
                  <b>Applications</b>
                </span>
                <span className="win-search">
                  Search… <Search size={11} />
                </span>
                <span className="win-btn">New application</span>
              </div>
              <div className="win-body">
                <aside className="win-side">
                  <small>This week</small>
                  <strong>Placement season</strong>
                  <div className="win-tabs">
                    <span className="on">Deadlines</span>
                    <span>Notes</span>
                  </div>
                  <ul>
                    <li>
                      <b>Pixelforge OA</b>
                      <span>2 DSA + 1 React task · tomorrow</span>
                    </li>
                    <li>
                      <b>Nimbus Labs</b>
                      <span>Technical round, MERN stack</span>
                    </li>
                    <li>
                      <b>Quanta Pay</b>
                      <span>Apply before Friday</span>
                    </li>
                  </ul>
                  <div className="win-note">Prepare system design basics before Monday.</div>
                </aside>
                <div className="win-main">
                  <div className="win-crumb">Board · 8 applications</div>
                  <div className="win-cols">
                    {[
                      ['Wishlist', ['Quanta Pay', 'Vertex Robotics']],
                      ['Applied', ['Orbit Analytics', 'Lumen Health']],
                      ['Interview', ['Nimbus Labs']],
                      ['Offer', ['Skyline Cloud']],
                    ].map(([col, cards]) => (
                      <div key={col} className="win-col">
                        <span className="win-col-h">
                          {col} <em>{cards.length}</em>
                        </span>
                        {cards.map((c) => (
                          <div key={c} className={`win-card ${c === 'Nimbus Labs' ? 'sel' : ''}`}>
                            <b>{c}</b>
                            <span>Intern</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="tiles">
            <div className="tile">
              <h3>
                <ShieldCheck size={15} /> Checked Twice
              </h3>
              <p>Forms validate as you type, and the server checks every request again before saving.</p>
            </div>
            <div className="tile">
              <h3>
                <Smartphone size={15} /> Any Screen
              </h3>
              <p>Tables become cards on a phone, and every action works without a mouse.</p>
            </div>
            <div className="tile">
              <h3>
                <SunMoon size={15} /> Light And Dark
              </h3>
              <p>Switch themes from the top bar. Your choice is remembered on this device.</p>
            </div>
          </div>
        </section>

        {/* ---------- Audience carousel ---------- */}
        <section className="lp-section" id="audience">
          <div className="lp-head lp-head-row">
            <div>
              <span className="pill-label">Use cases</span>
              <h2>
                Made For People Who
                <br />
                Apply Everywhere
              </h2>
            </div>
            <div className="carousel-ctrl">
              <button type="button" onClick={() => scrollCarousel(-1)} aria-label="Previous">
                <ArrowLeft size={16} />
              </button>
              <button type="button" className="on" onClick={() => scrollCarousel(1)} aria-label="Next">
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="carousel" ref={carouselRef}>
            {AUDIENCES.map(({ icon: Icon, title, text }, i) => (
              <article key={title} className={`aud ${i === 0 ? 'aud-lit' : ''}`}>
                <div className="aud-mark">
                  <Icon size={22} strokeWidth={2.2} />
                  {title}
                </div>
                <p>{text}</p>
                {i === 0 && (
                  <Link to={startPath} className="aud-cta">
                    Start your list
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="lp-section" id="faq">
          <div className="lp-head">
            <span className="pill-label">FAQ</span>
            <h2>
              Frequently Asked
              <br />
              Questions
            </h2>
          </div>
          <div className="faq">
            {FAQS.map(({ q, a }, i) => (
              <details key={q} open={i === 0}>
                <summary>
                  {q}
                  <span className="faq-icon" aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- Sign-up band ---------- */}
        <section className="lp-section lp-signup">
          <div>
            <span className="pill-label">Get started</span>
            <h2>
              Stay Ahead Of Your
              <br />
              Next Deadline
            </h2>
          </div>
          <div className="signup-side">
            <form className="signup" onSubmit={handleSignup}>
              <label className="signup-input">
                <Mail size={15} />
                <span className="sr-only">Email address</span>
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                {isAuthenticated ? 'Open dashboard' : 'Create account'}
              </button>
            </form>
            <p>Free, private to your account, and ready in under a minute.</p>
          </div>
        </section>

        {/* ---------- Footer ---------- */}
        <footer className="lp-footer">
          <div className="foot-top">
            <Logo />
          </div>
          <div className="foot-cols">
            <div>
              <h4>Product</h4>
              <Link to="/app">Dashboard</Link>
              <Link to="/app/applications">Applications</Link>
              <Link to="/app/board">Pipeline board</Link>
              <a href="#features">Quick add</a>
            </div>
            <div>
              <h4>Account</h4>
              <Link to="/login">Log in</Link>
              <Link to="/register">Create account</Link>
            </div>
            <div>
              <h4>Project</h4>
              <a href="https://github.com/anu091104/hiretrack" target="_blank" rel="noreferrer">
                Source code
              </a>
                <a href={`${API_URL}/health`} target="_blank" rel="noreferrer">
                API health
              </a>
              <a href="https://github.com/anu091104/hiretrack#readme" target="_blank" rel="noreferrer">
                Documentation
              </a>
            </div>
            <div>
              <h4>Author</h4>
              <a href="https://github.com/anu091104" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href="https://linkedin.com/in/anushka0904" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 HireTrack. Built by Anushka Srivastava.</span>
            <span className={`status status-${apiStatus}`}>
              <i />
              {
                {
                  checking: 'Checking status',
                  ok: 'All systems operational',
                  degraded: 'Database unavailable',
                  down: 'API offline',
                }[apiStatus]
              }
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
