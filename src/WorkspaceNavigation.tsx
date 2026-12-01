import { useEffect } from "react";
import {
  Archive,
  BookOpen,
  ChartNoAxesCombined,
  Layers3,
  LayoutDashboard,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import type { Course } from "./api";
import { DialogLayer } from "./ui";

export const workspacePages = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "statistics", label: "Statistics", icon: ChartNoAxesCombined },
  { id: "archived", label: "Archived", icon: Archive },
] as const;

export function WorkspaceNavigation({
  page,
  courseId,
  courses,
  name,
  open,
  onClose,
  onCreate,
}: {
  page: string;
  courseId?: string;
  courses: Course[];
  name: string;
  open: boolean;
  onClose: () => void;
  onCreate: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 761px)");
    const onResize = () => {
      if (desktop.matches) onClose();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, [open, onClose]);

  const content = (
    <aside
      className="sidebar"
      aria-label="Workspace sidebar"
      id={open ? undefined : "workspace-menu"}
    >
      <div className="sidebar-heading">
        <a
          className="brand"
          href="#/dashboard"
          onClick={onClose}
          aria-label="Recall overview"
        >
          <span className="brand-mark">
            <Layers3 size={22} strokeWidth={1.8} />
          </span>
          <span>
            recall<span className="brand-period">.</span>
          </span>
        </a>
        {open && (
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        )}
      </div>
      <div className="sidebar-scroll">
        <div className="nav-caption">Workspace</div>
        <nav aria-label="Workspace">
          {workspacePages.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#/${id}`}
              className="nav-item"
              onClick={onClose}
              aria-current={!courseId && page === id ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "courses" && courses.length > 0 && (
                <span className="nav-count">{courses.length}</span>
              )}
            </a>
          ))}
        </nav>
        <div className="nav-caption course-caption">
          Your courses
          <button
            type="button"
            className="icon-button"
            aria-label="Add course"
            onClick={onCreate}
          >
            <Plus size={16} />
          </button>
        </div>
        <nav className="course-nav" aria-label="Your courses">
          {courses.map((course, index) => (
            <a
              key={course.id}
              className="nav-item"
              href={`#/course/${course.id}`}
              onClick={onClose}
              aria-current={courseId === course.id ? "page" : undefined}
              title={course.name}
            >
              <span className={`course-dot color-${index % 4}`} />
              <span>{course.name}</span>
            </a>
          ))}
          {!courses.length && <p className="sidebar-empty">No courses yet</p>}
        </nav>
      </div>
      <div className="sidebar-bottom">
        <a
          href="#/settings"
          className="nav-item"
          onClick={onClose}
          aria-current={!courseId && page === "settings" ? "page" : undefined}
        >
          <Settings2 size={18} />
          Settings
        </a>
        <div className="profile">
          <div className="profile-avatar" aria-hidden="true">
            {name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <strong>{name}</strong>
            <span>Personal account</span>
          </div>
        </div>
      </div>
    </aside>
  );
  return open ? (
    <DialogLayer
      id="workspace-menu"
      label="Workspace navigation"
      className="drawer-layer"
      onClose={onClose}
    >
      {content}
    </DialogLayer>
  ) : (
    content
  );
}
