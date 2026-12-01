import React, { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  ChevronRight,
  ChartNoAxesCombined,
  Archive,
  Plus,
  Search,
  Menu,
  Check,
  Clock3,
  Layers3,
  Target,
  CalendarDays,
  Play,
  ShieldCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import {
  api,
  percent,
  number,
  day,
  resumeLabel,
  type Course,
  type SessionSummary,
  type Unit,
} from "./api";
import { Empty, Loading, ErrorNotice, Stat } from "./ui";
import CourseDetail, { type CourseTab } from "./CourseDetail";
import {
  WorkspaceNavigation,
  workspacePages as navItems,
} from "./WorkspaceNavigation";
import { StudySession } from "./StudySession";
import { CreateCourse, SessionSetup } from "./dialogs";
import SettingsPage from "./SettingsPage";
import Statistics from "./Statistics";
import { reviewNotice, useReviewsDue } from "./review-availability";

type Page = "dashboard" | "courses" | "archived" | "statistics" | "settings";
function readRoute() {
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const courseTab: CourseTab =
    parts[2] === "statistics" ||
    parts[2] === "units" ||
    parts[2] === "cards" ||
    parts[2] === "problems"
      ? parts[2]
      : "study";
  return {
    page: ([
      "dashboard",
      "courses",
      "archived",
      "statistics",
      "settings",
    ].includes(parts[0])
      ? parts[0]
      : "dashboard") as Page,
    courseId: parts[0] === "course" ? parts[1] : undefined,
    courseTab,
    sessionId: parts[0] === "session" ? parts[1] : undefined,
  };
}
export default function App() {
  const [route, setRoute] = useState(readRoute),
    [sidebar, setSidebar] = useState(false),
    [data, setData] = useState<any>(null),
    [user, setUser] = useState<any>({}),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [create, setCreate] = useState(false),
    [sessionSetup, setSessionSetup] = useState<Course | null>(null),
    [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      setSidebar(false);
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    let live = true;
    api("dashboard")
      .then((d) => {
        if (live) {
          setData(d);
          setError("");
        }
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [revision]);
  useEffect(() => {
    api("settings.get")
      .then((s) => {
        document.documentElement.dataset.theme =
          s.theme === "light" ? "light" : "dark";
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    fetch("/api/me")
      .then(async (r) => {
        if (r.status === 401) {
          setUser({ needsSignIn: true });
          return;
        }
        const body: any = await r.json();
        setUser(body.data || {});
      })
      .catch(() => {});
  }, []);
  const go = (path: string) => {
    location.hash = path;
  };
  const courses: Course[] = data?.courses || [];
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const closeNavigation = useCallback(() => setSidebar(false), []);
  const pageTitle = route.courseId
    ? "Course workspace"
    : route.page === "dashboard"
      ? "Overview"
      : route.page === "courses"
        ? "Your courses"
        : route.page === "archived"
          ? "Archived courses"
          : route.page === "statistics"
            ? "Statistics"
            : "Settings";
  if (user.needsSignIn)
    return (
      <main className="study-session">
        <section className="panel study-empty" style={{ marginTop: "12vh" }}>
          <ShieldCheck size={32} />
          <span className="eyebrow">RECALL · PRIVATE ACADEMIC WORKSPACE</span>
          <h1>Sign in to Recall</h1>
          <p className="muted">
            Sign in to access your courses, reviews, and study history.
          </p>
          <a
            className="button primary"
            href="/signin-with-chatgpt?return_to=/"
            target="_top"
          >
            Sign in with ChatGPT
          </a>
        </section>
      </main>
    );
  if (route.sessionId)
    return (
      <div className="app">
        <StudySession
          sessionId={route.sessionId}
          onClose={() => {
            refresh();
            go("/dashboard");
          }}
          onChanged={refresh}
          onSessionChange={(id) => go(`/session/${id}`)}
        />
      </div>
    );
  return (
    <div className="app-shell">
      <WorkspaceNavigation
        page={route.page}
        courseId={route.courseId}
        courses={courses}
        name={user.name || "Your workspace"}
        open={sidebar}
        onClose={closeNavigation}
        onCreate={() => {
          closeNavigation();
          setCreate(true);
        }}
      />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setSidebar(true)}
              aria-label="Open navigation"
              aria-expanded={sidebar}
              aria-controls="workspace-menu"
              aria-haspopup="dialog"
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={13} />
            <strong>
              {route.courseId
                ? courses.find((course) => course.id === route.courseId)
                    ?.name || "Course"
                : navItems.find((x) => x.id === route.page)?.label ||
                  "Settings"}
            </strong>
          </div>
          <span className="private-badge">
            <ShieldCheck size={15} />
            Private workspace
          </span>
        </header>
        <div className="page-content">
          {route.courseId ? (
            <CourseDetail
              key={route.courseId}
              id={route.courseId}
              initialTab={route.courseTab}
              revision={revision}
              refresh={refresh}
              onSession={(id) => go(`/session/${id}`)}
            />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  {route.page === "dashboard" && (
                    <div className="eyebrow">{today}</div>
                  )}
                  <h1>{pageTitle}</h1>
                </div>
                {["dashboard", "courses"].includes(route.page) && (
                  <button
                    className="button secondary"
                    onClick={() => setCreate(true)}
                  >
                    <Plus size={16} />
                    Add course
                  </button>
                )}
              </div>
              <ErrorNotice message={error} />
              {loading ? (
                <Loading />
              ) : route.page === "dashboard" ? (
                <Dashboard
                  data={data}
                  onCreate={() => setCreate(true)}
                  onStudy={setSessionSetup}
                  onCourse={(id, tab) =>
                    go(`/course/${id}${tab ? `/${tab}` : ""}`)
                  }
                />
              ) : route.page === "courses" || route.page === "archived" ? (
                <CoursesPage
                  archived={route.page === "archived"}
                  activeCourses={courses}
                  revision={revision}
                  onCreate={() => setCreate(true)}
                  onCourse={(id) => go(`/course/${id}`)}
                  refresh={refresh}
                />
              ) : route.page === "statistics" ? (
                <Statistics courses={courses} />
              ) : (
                <SettingsPage refresh={refresh} />
              )}
            </>
          )}
        </div>
      </main>
      {create && (
        <CreateCourse
          onClose={() => setCreate(false)}
          onCreated={(id) => {
            setCreate(false);
            refresh();
            go(`/course/${id}`);
          }}
        />
      )}
      {sessionSetup && (
        <SessionSetup
          course={sessionSetup}
          onReviewAction={(action) => {
            setSessionSetup(null);
            go(
              `/course/${sessionSetup.id}/${action === "library" ? "cards" : action === "settings" ? "study" : "units"}`,
            );
          }}
          onClose={() => setSessionSetup(null)}
          onStarted={(id) => {
            setSessionSetup(null);
            go(`/session/${id}`);
          }}
        />
      )}
    </div>
  );
}
function Dashboard({
  data,
  onCreate,
  onStudy,
  onCourse,
}: {
  data: any;
  onCreate: () => void;
  onStudy: (c: Course) => void;
  onCourse: (id: string, tab?: CourseTab) => void;
}) {
  const courses: Course[] = data?.courses || [],
    s = data?.stats || {};
  const due =
    s.dueCards ?? s.due ?? courses.reduce((n, c) => n + (c.dueCards || 0), 0);
  const active = s.introducedCards ?? s.activeCards ?? 0;
  const newCards = s.unintroducedCards ?? 0;
  const recent = data?.recentSessions || [];
  const resume: SessionSummary | null = data?.resumeSession ?? null;
  const trend = data?.trend || s.workload || s.trends || data?.workload || [];
  const reviewsDue = useReviewsDue({
    dueCards: due,
    nextReviewAt: s.nextReviewAt,
  });
  const waitingCourse = courses.find((course) => course.unintroducedCards);
  const nextCourse =
    courses.find(
      (course) =>
        course.dueCards || Date.parse(course.nextReviewAt ?? "") <= Date.now(),
    ) ??
    waitingCourse ??
    courses.find((course) => course.nextReviewAt === s.nextReviewAt) ??
    courses[0];
  const message = resume
    ? `${resume.courseName} · ${resume.answered} of ${resume.total} complete`
    : reviewsDue
      ? due > 0
        ? `${number(due)} ${due === 1 ? "card is" : "cards are"} ready to review.`
        : "A review is ready."
      : courses.length
        ? reviewNotice(
            s,
            courses.some((course) => course.unitCount),
            false,
          ).message
        : "Add a course to organize and study your material.";
  const introduce = !resume && !reviewsDue && waitingCourse;
  return (
    <>
      <div className="dashboard-grid">
        <section className="focus-card">
          <div className="focus-top">
            <span className="eyebrow">Study queue</span>
          </div>
          <div className="focus-content">
            <div>
              <h2>
                {resume
                  ? "Pick up where you left off."
                  : reviewsDue
                    ? "Ready to review"
                    : courses.length
                      ? "Your next session"
                      : "Start your library"}
              </h2>
              <p>{message}</p>
              <div className="button-row">
                {resume && (
                  <a className="button primary" href={`#/session/${resume.id}`}>
                    <Play size={16} fill="currentColor" />{" "}
                    {resumeLabel(resume.mode)}
                  </a>
                )}
                {introduce && (
                  <button
                    className="button primary"
                    onClick={() => onCourse(introduce.id, "units")}
                  >
                    Introduce cards
                  </button>
                )}
                <button
                  className={`button ${resume || introduce ? "secondary" : "primary"}`}
                  onClick={() =>
                    nextCourse ? onStudy(nextCourse) : onCreate()
                  }
                >
                  {nextCourse ? (
                    "Start a study session"
                  ) : (
                    <>
                      <Plus size={17} /> Add your first course
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="focus-art" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="orbit orbit-three" />
              <div className="art-card back">
                <span />
                <span />
                <span />
              </div>
              <div className="art-card front">
                <Layers3 size={30} />
                <div className="art-line" />
                <div className="art-line short" />
                <div className="art-check">
                  <Check size={13} />
                </div>
              </div>
              <span className="art-star">✧</span>
            </div>
          </div>
          {s.dailyGoal > 0 && (
            <div className="focus-bottom">
              <CalendarDays size={15} />
              <span>
                {number(s.todayReviews)} / {number(s.dailyGoal)} reviewed today
              </span>
              <progress
                value={Math.min(s.todayReviews ?? 0, s.dailyGoal)}
                max={s.dailyGoal}
                aria-label="Daily review goal"
              />
            </div>
          )}
        </section>
        <div className="stats-grid">
          <Stat
            label="Ready to review"
            value={number(due)}
            detail="Due across active courses"
            icon={<Clock3 size={17} />}
            accent
          />
          <Stat
            label="Introduced cards"
            value={number(active)}
            detail={`${number(newCards)} waiting in your library`}
            icon={<Layers3 size={17} />}
          />
          <Stat
            label="Review success"
            value={percent(s.reviewAccuracy ?? s.reviewSuccessRate)}
            detail="Scheduled reviews only"
            icon={<Target size={17} />}
          />
          <Stat
            label="Practice accuracy"
            value={percent(s.practiceAccuracy)}
            detail="Quizzes & problem practice"
            icon={<ChartNoAxesCombined size={17} />}
          />
        </div>
      </div>
      <div className="section-title">
        <div>
          <h2>
            Your courses <span className="count-pill">{courses.length}</span>
          </h2>
        </div>
        <a className="text-button" href="#/courses">
          View all courses
        </a>
      </div>
      {!courses.length ? (
        <section className="panel onboarding">
          <div className="onboarding-icon">
            <BookOpen size={31} />
          </div>
          <div>
            <h3>Add your first course</h3>
            <p>
              Choose from the Acellus catalog or create your own. Your library
              stays separate from your review queue until you’re ready.
            </p>
          </div>
          <button className="button secondary" onClick={onCreate}>
            <Plus size={16} />
            Create a course
          </button>
        </section>
      ) : (
        <div className="courses-grid">
          {courses.slice(0, 6).map((c, i) => (
            <CourseCard
              course={c}
              index={i}
              key={c.id}
              onClick={() => onCourse(c.id)}
            />
          ))}
        </div>
      )}
      <div className="lower-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Study rhythm</h2>
              <p>Your recorded activity over time</p>
            </div>
            <span className="subtle-badge">LAST 30 DAYS</span>
          </div>
          {trend.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient
                      id="activityFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="var(--sage)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--sage)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted)", fontSize: 12 }}
                    tickFormatter={day}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      background: "var(--panel)",
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="reviews"
                    name="Reviews"
                    stroke="var(--sage)"
                    fill="url(#activityFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <div className="chart-grid">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div>
                <ChartNoAxesCombined size={23} />
                <p>Your rhythm starts with your first session.</p>
              </div>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent sessions</h2>
              <p>Reviews, quizzes, and practice</p>
            </div>
            <Clock3 size={17} className="muted" />
          </div>
          {recent.length ? (
            <div className="activity-list">
              {recent.slice(0, 5).map((r: any) => (
                <a
                  key={r.id}
                  href={`#/session/${r.id}`}
                  className="activity-row"
                >
                  <div
                    className={`activity-icon ${r.mode === "review" ? "sage" : "amber"}`}
                  >
                    {r.mode === "review" ? (
                      <Layers3 size={17} />
                    ) : (
                      <Target size={17} />
                    )}
                  </div>
                  <div>
                    <strong>
                      {r.courseName ||
                        courses.find((c) => c.id === r.courseId)?.name ||
                        "Study session"}
                    </strong>
                    <span>
                      {r.mode === "review"
                        ? "Scheduled review"
                        : r.mode === "problem"
                          ? "Problem practice"
                          : "Practice quiz"}{" "}
                      · {r.total || r.questionCount || 0} questions
                    </span>
                  </div>
                  <div className="activity-meta">
                    <strong>
                      {r.status === "active"
                        ? r.answered < r.total
                          ? `${r.answered} of ${r.total} complete`
                          : "Open session"
                        : r.accuracy == null
                          ? "Complete"
                          : percent(r.accuracy)}
                    </strong>
                    <span>{day(r.createdAt || r.startedAt || Date.now())}</span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="activity-empty">
              <Clock3 size={24} />
              <h3>No sessions yet</h3>
              <p>Completed sessions will appear here.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
export function CourseCard({
  course: c,
  index = 0,
  onClick,
}: {
  course: Course;
  index?: number;
  onClick: () => void;
}) {
  const total = c.totalCards || 0;
  const introduced =
    c.introducedCards ?? (c.activeCards || 0) + (c.suspendedCards || 0);
  return (
    <button className={`course-card color-${index % 4}`} onClick={onClick}>
      <div className="course-card-top">
        <span className="course-subject">{c.subject || "CUSTOM COURSE"}</span>
        <span className="course-glyph">
          {c.isMath ? <span>ƒ</span> : <BookOpen size={19} />}
        </span>
      </div>
      <h3>{c.name}</h3>
      <div className="course-subline">
        {c.unitCount ?? c.unitsCount ?? 0} units <span>·</span> {number(total)}{" "}
        cards {c.isMath && <span>· Concept + practice</span>}
      </div>
      <div className="course-progress">
        <span
          style={{
            width: `${total ? Math.min(100, (introduced / total) * 100) : 0}%`,
          }}
        />
      </div>
      <div className="course-card-bottom">
        <span>
          {number(introduced)} <span className="muted">introduced</span>
        </span>
        <span className={`due-badge ${c.dueCards ? "has-due" : ""}`}>
          {c.dueCards ? `${c.dueCards} due` : "Open course"}
        </span>
      </div>
    </button>
  );
}
function CoursesPage({
  archived,
  activeCourses,
  revision,
  onCreate,
  onCourse,
  refresh,
}: {
  archived: boolean;
  activeCourses: Course[];
  revision: number;
  onCreate: () => void;
  onCourse: (id: string) => void;
  refresh: () => void;
}) {
  const [courses, setCourses] = useState<Course[]>([]),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!archived) {
      setCourses(activeCourses);
      return;
    }
    setLoading(true);
    api<Course[]>("courses.list", { archived: true })
      .then(setCourses)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [archived, activeCourses, revision]);
  const visible = courses.filter((c) =>
    `${c.name} ${c.subject}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="list-toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            aria-label="Search courses"
            placeholder="Search your courses…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="muted">
          {courses.length} {archived ? "archived" : "active"} courses
        </span>
      </div>
      <ErrorNotice message={error} />
      {loading ? (
        <Loading />
      ) : visible.length ? (
        <div className="courses-grid">
          {visible.map((c, i) => (
            <CourseCard
              key={c.id}
              course={c}
              index={i}
              onClick={() => onCourse(c.id)}
            />
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty
            title={
              query
                ? "No matching courses"
                : archived
                  ? "Knowledge worth keeping"
                  : "Start your course library"
            }
            body={
              query
                ? "Try another course name or subject."
                : archived
                  ? "Completed courses will live here, with every card and study record preserved."
                  : "Add a course from the official Acellus catalog or create a custom course."
            }
            icon={archived ? <Archive size={27} /> : undefined}
            action={
              !archived && !query ? (
                <button className="button primary" onClick={onCreate}>
                  <Plus size={16} />
                  Add a course
                </button>
              ) : undefined
            }
          />
        </section>
      )}
    </>
  );
}
