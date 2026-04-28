"use client";

import { useEffect, useMemo, useState } from "react";

type Priority = "high" | "medium" | "low";
type Category = "work" | "private" | "other";

type Todo = {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  category: Category;
  dueDate: string | null;
  createdAt: number;
};

type CategoryFilter = "all" | Category;
type PriorityFilter = "all" | Priority;

const STORAGE_KEY = "todoapp2.todos.v2";
const LEGACY_KEY = "todoapp2.todos.v1";

const CATEGORY_LABEL: Record<Category, string> = {
  work: "仕事",
  private: "プライベート",
  other: "その他",
};

const PRIORITY_LABEL: Record<Priority, string> = {
  high: "高",
  medium: "中",
  low: "低",
};

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState<Category>("other");
  const [dueDate, setDueDate] = useState("");

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");

  const [exiting, setExiting] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setTodos(JSON.parse(raw));
      } else {
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy) {
          const old: { id: string; text: string; done: boolean }[] =
            JSON.parse(legacy);
          setTodos(
            old.map((t) => ({
              ...t,
              priority: "medium",
              category: "other",
              dueDate: null,
              createdAt: Date.now(),
            })),
          );
        }
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }, [todos, hydrated]);

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      {
        id: crypto.randomUUID(),
        text: trimmed,
        done: false,
        priority,
        category,
        dueDate: dueDate || null,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setText("");
    setDueDate("");
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    );
  };

  const deleteTodo = (id: string) => {
    setExiting((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setTodos((prev) => prev.filter((t) => t.id !== id));
      setExiting((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 240);
  };

  const filtered = useMemo(() => {
    const list = todos.filter(
      (t) =>
        (categoryFilter === "all" || t.category === categoryFilter) &&
        (priorityFilter === "all" || t.priority === priorityFilter),
    );
    return list.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pr !== 0) return pr;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt - a.createdAt;
    });
  }, [todos, categoryFilter, priorityFilter]);

  const total = todos.length;
  const completed = todos.filter((t) => t.done).length;
  const rate = total === 0 ? 0 : completed / total;

  const categoryCounts = useMemo(() => {
    const counts: Record<Category, { done: number; total: number }> = {
      work: { done: 0, total: 0 },
      private: { done: 0, total: 0 },
      other: { done: 0, total: 0 },
    };
    for (const t of todos) {
      counts[t.category].total += 1;
      if (t.done) counts[t.category].done += 1;
    }
    return counts;
  }, [todos]);

  return (
    <main className="container">
      <header className="header">
        <h1 className="title">ToDo</h1>
        <p className="subtitle">今日やることを書き出そう</p>
      </header>

      <StatsCard
        completed={completed}
        total={total}
        rate={rate}
        categoryCounts={categoryCounts}
      />

      <form className="form" onSubmit={addTodo}>
        <input
          className="form-text"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="新しいタスクを入力..."
          aria-label="新しいタスク"
        />
        <div className="form-row">
          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            aria-label="カテゴリ"
          >
            <option value="work">仕事</option>
            <option value="private">プライベート</option>
            <option value="other">その他</option>
          </select>
          <select
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            aria-label="優先度"
          >
            <option value="high">優先度: 高</option>
            <option value="medium">優先度: 中</option>
            <option value="low">優先度: 低</option>
          </select>
          <input
            className="date-input"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="締切日"
          />
          <button className="add-btn" type="submit" disabled={!text.trim()}>
            追加
          </button>
        </div>
      </form>

      <div className="filters">
        <div className="filter-row">
          <span className="filter-label">カテゴリ</span>
          <FilterChip
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
            label="全て"
          />
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <FilterChip
              key={c}
              active={categoryFilter === c}
              onClick={() => setCategoryFilter(c)}
              label={CATEGORY_LABEL[c]}
              dotColor={`var(--cat-${c})`}
            />
          ))}
        </div>
        <div className="filter-row">
          <span className="filter-label">優先度</span>
          <FilterChip
            active={priorityFilter === "all"}
            onClick={() => setPriorityFilter("all")}
            label="全て"
          />
          {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
            <FilterChip
              key={p}
              active={priorityFilter === p}
              onClick={() => setPriorityFilter(p)}
              label={PRIORITY_LABEL[p]}
              dotColor={`var(--pri-${p})`}
            />
          ))}
        </div>
      </div>

      {hydrated && filtered.length === 0 ? (
        <p className="empty">
          {todos.length === 0
            ? "タスクはまだありません"
            : "条件に合うタスクはありません"}
        </p>
      ) : (
        <ul className="list">
          {filtered.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              exiting={exiting.has(todo.id)}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
            />
          ))}
        </ul>
      )}
    </main>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  dotColor,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  dotColor?: string;
}) {
  return (
    <button
      type="button"
      className={`chip${active ? " active" : ""}`}
      onClick={onClick}
    >
      {dotColor && (
        <span className="chip-dot" style={{ background: dotColor }} />
      )}
      {label}
    </button>
  );
}

function TodoItem({
  todo,
  exiting,
  onToggle,
  onDelete,
}: {
  todo: Todo;
  exiting: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <li
      className={`item pri-${todo.priority}${todo.done ? " done" : ""}${
        exiting ? " exiting" : ""
      }`}
    >
      <input
        className="checkbox"
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
        aria-label={`${todo.text}を完了にする`}
      />
      <div className="body">
        <span className={`text${todo.done ? " done" : ""}`}>{todo.text}</span>
        <div className="meta">
          <span className={`tag tag-category ${todo.category}`}>
            {CATEGORY_LABEL[todo.category]}
          </span>
          <span className={`tag tag-priority ${todo.priority}`}>
            優先度 {PRIORITY_LABEL[todo.priority]}
          </span>
          {todo.dueDate && <DueTag date={todo.dueDate} done={todo.done} />}
        </div>
      </div>
      <button
        type="button"
        className="delete-btn"
        onClick={() => onDelete(todo.id)}
        aria-label={`${todo.text}を削除`}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M3 4h10M6.5 4V2.5h3V4M5 4l.5 9h5L11 4M7 6.5v4M9 6.5v4" />
        </svg>
      </button>
    </li>
  );
}

function DueTag({ date, done }: { date: string; done: boolean }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(date + "T00:00:00");
  const diff = Math.round((due.getTime() - today.getTime()) / 86400000);

  let cls = "tag tag-due";
  let label = "";
  if (done) {
    label = formatDate(due);
  } else if (diff < 0) {
    cls += " overdue";
    label = `${formatDate(due)} (${-diff}日超過)`;
  } else if (diff === 0) {
    cls += " today";
    label = "今日まで";
  } else if (diff === 1) {
    cls += " today";
    label = "明日まで";
  } else {
    label = `${formatDate(due)} (あと${diff}日)`;
  }
  return <span className={cls}>📅 {label}</span>;
}

function formatDate(d: Date) {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function StatsCard({
  completed,
  total,
  rate,
  categoryCounts,
}: {
  completed: number;
  total: number;
  rate: number;
  categoryCounts: Record<Category, { done: number; total: number }>;
}) {
  const radius = 50;
  const stroke = 10;
  const size = 120;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - rate);

  return (
    <section className="stats-card" aria-label="完了状況">
      <div className="ring-wrap">
        <svg
          className="ring-svg"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            className="ring-track"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
          />
          <circle
            className="ring-progress"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="ring-center">
          <span className="ring-percent">{Math.round(rate * 100)}%</span>
          <span className="ring-label">DONE</span>
        </div>
      </div>
      <div className="stats-info">
        <div className="stats-row">
          <span>完了 / 全体</span>
          <span>
            <b>{completed}</b> / {total} 件
          </span>
        </div>
        <div className="stats-bars">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((cat) => {
            const { done, total: catTotal } = categoryCounts[cat];
            const w = catTotal === 0 ? 0 : (done / catTotal) * 100;
            return (
              <div key={cat} className="stats-bar">
                <span className="stats-bar-label">{CATEGORY_LABEL[cat]}</span>
                <div className="stats-bar-track">
                  <div
                    className="stats-bar-fill"
                    style={{
                      width: `${w}%`,
                      background: `var(--cat-${cat})`,
                    }}
                  />
                </div>
                <span className="stats-bar-count">
                  {done}/{catTotal}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
