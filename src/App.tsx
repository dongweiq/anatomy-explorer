import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accessibility,
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Bone,
  BookOpen,
  Bookmark,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  ClipboardList,
  Eye,
  EyeOff,
  Focus,
  Heart,
  Info,
  Layers,
  Lightbulb,
  Maximize2,
  Menu,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  ScanLine,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AnatomyCanvas from "./AnatomyCanvas";
import type { CanvasAPI, LabelPoint } from "./AnatomyCanvas";
import {
  articleFor,
  BY_ID,
  catalogFor,
  DEFAULT_SELECTION,
  DEFAULT_STATE,
  REGIONS,
  SIDE_NAMES,
  STRUCTURES,
  SYSTEMS,
  useAnatomy,
} from "./data";
import type { Region, Structure, System, ViewerState } from "./data";
type Modal = "atlas" | "favorites" | "help" | "about" | "regions" | null;
const icons: Record<System, LucideIcon> = {
  muscles: Activity,
  skeleton: Bone,
  organs: Heart,
  vessels: Activity,
  nerves: Sparkles,
  skin: ShieldCheck,
};
function StructureMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="m24 6 18 10-18 10L6 16 24 6Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="m7 25 17 10 17-10M7 34l17 10 17-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 7v18" stroke="currentColor" strokeWidth="2" opacity=".45" />
    </svg>
  );
}
function storageRead<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function IconButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  disabled = false,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      className={`icon-button ${active ? "active" : ""} ${className}`}
      onClick={onClick}
    >
      <Icon size={19} strokeWidth={1.7} />
    </button>
  );
}
export default function App() {
  const [history, setHistory] = useState<{
    items: ViewerState[];
    index: number;
  }>({ items: [structuredClone(DEFAULT_STATE)], index: 0 });
  const state = history.items[history.index];
  const [selected, setSelected] = useState<string | null>(DEFAULT_SELECTION);
  const [activeSystem, setActiveSystem] = useState<System>("muscles");
  const [libraryTab, setLibraryTab] = useState<"systems" | "structures">(
    "systems",
  );
  const [modal, setModal] = useState<Modal>(null);
  const [exportImage, setExportImage] = useState("");
  const [detailTab, setDetailTab] = useState<
    "overview" | "attachments" | "notes"
  >("overview");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [meshCount, setMeshCount] = useState(0);
  const [labels, setLabels] = useState<LabelPoint[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() =>
    storageRead<string[]>("body-favorites", [DEFAULT_SELECTION])
      .map((id) =>
        id === "e:Left sternocostal part of pectoralis major"
          ? DEFAULT_SELECTION
          : id,
      )
      .filter((id) => BY_ID[id]),
  );
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    storageRead("body-notes", {}),
  );
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [view, setView] = useState("front");
  const [mobileLibrary, setMobileLibrary] = useState(false);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const scene = useRef<CanvasAPI>(null);
  const search = useRef<HTMLInputElement>(null);
  const searchWrap = useRef<HTMLDivElement>(null);
  const structure = selected ? BY_ID[selected] : undefined;
  const article = structure ? articleFor(structure) : null;
  const catalog = useMemo(
    () => catalogFor(state),
    [
      state.sex,
      state.systems.organs,
      state.systems.vessels,
      state.systems.nerves,
      state.systems.skin,
    ],
  );
  const counts = useMemo(
    () =>
      Object.fromEntries(
        SYSTEMS.map((s) => [
          s.id,
          catalog.filter((item) => item.system === s.id).length,
        ]),
      ),
    [catalog],
  );
  const visibleCount = catalog.filter(
    (s) =>
      state.systems[s.system] &&
      !state.hidden.includes(s.id) &&
      (!state.isolated || s.id === state.isolated) &&
      (s.layer !== "superficial muscles" || state.depth >= 2) &&
      (!(s.system === "muscles") || state.depth > 0),
  ).length;
  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return STRUCTURES.filter(
      (s) =>
        (s.dataset === (useAnatomy(state) ? "anatomy" : "ecorche") ||
          (s.dataset === "anatomy" &&
            !["skeleton", "muscles"].includes(s.system))) &&
        (!s.sex || s.sex === state.sex) &&
        `${s.zh} ${s.en} ${SIDE_NAMES[s.side]}`.toLowerCase().includes(q),
    ).slice(0, 24);
  }, [query, state]);
  const notify = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }, []);
  const change = useCallback((update: (draft: ViewerState) => void) => {
    setHistory((old) => {
      const next = structuredClone(old.items[old.index]);
      update(next);
      if (JSON.stringify(next) === JSON.stringify(old.items[old.index]))
        return old;
      const items = [...old.items.slice(0, old.index + 1), next].slice(-40);
      return { items, index: items.length - 1 };
    });
  }, []);
  const undo = useCallback(
    () => setHistory((old) => ({ ...old, index: Math.max(0, old.index - 1) })),
    [],
  );
  const redo = useCallback(
    () =>
      setHistory((old) => ({
        ...old,
        index: Math.min(old.items.length - 1, old.index + 1),
      })),
    [],
  );
  const toggleFavorite = () => {
    if (!selected) return;
    setFavorites((old) =>
      old.includes(selected)
        ? old.filter((x) => x !== selected)
        : [...old, selected],
    );
    notify(favorites.includes(selected) ? "已取消收藏" : "已加入学习收藏");
  };
  const selectStructure = useCallback((id: string) => {
    setSelected(id);
    const s = BY_ID[id];
    if (s) setActiveSystem(s.system);
    setDetailTab("overview");
    setMobileDetail(false);
  }, []);
  const openStructure = useCallback(
    (s: Structure) => {
      change((draft) => {
        if (s.dataset === "ecorche") {
          draft.sex = "male";
          draft.systems.organs = false;
          draft.systems.vessels = false;
          draft.systems.nerves = false;
          draft.systems.skin = false;
        } else if (s.sex) {
          draft.sex = s.sex as "male" | "female";
        } else if (
          s.dataset === "anatomy" &&
          !["muscles", "skeleton"].includes(s.system)
        ) {
          draft.systems.muscles = false;
          draft.systems.skin = false;
        }
        draft.systems[s.system] = true;
        draft.isolated = null;
        draft.hidden = draft.hidden.filter((id) => id !== s.id);
        if (s.layer === "deep muscles") draft.depth = 1;
        else if (s.system === "muscles") draft.depth = 2;
      });
      selectStructure(s.id);
      setQuery("");
      setSearchOpen(false);
      setModal(null);
      setMobileLibrary(false);
    },
    [change, selectStructure],
  );
  const reset = () => {
    change((draft) => Object.assign(draft, structuredClone(DEFAULT_STATE)));
    setSelected(DEFAULT_SELECTION);
    setActiveSystem("muscles");
    setView("front");
    setDetailTab("overview");
    setIsRotating(false);
    scene.current?.reset();
    notify("已恢复初始模型与视角");
  };
  const showSystem = (id: System, solo = false) => {
    change((draft) => {
      if (solo) {
        SYSTEMS.forEach(
          (s) => (draft.systems[s.id] = s.id === id || s.id === "skeleton"),
        );
        if (id === "skin") draft.opacity = 0.6;
      } else {
        draft.systems[id] = !draft.systems[id];
      }
      draft.isolated = null;
      if (id === "muscles" && draft.depth === 0) draft.depth = 2;
    });
    setActiveSystem(id);
  };
  const hide = () => {
    if (!selected) return;
    change((d) => {
      d.hidden.push(selected);
      if (d.isolated === selected) d.isolated = null;
    });
    notify("已隐藏选中结构，可撤销恢复");
  };
  const isolate = () => {
    if (!selected) return;
    change((d) => {
      d.isolated = d.isolated === selected ? null : selected;
      d.hidden = d.hidden.filter((id) => id !== selected);
    });
    notify(state.isolated ? "已显示其他结构" : "正在单独显示选中结构");
  };
  const transparent = () => {
    if (!selected) return;
    change((d) => {
      d.transparent = d.transparent.includes(selected)
        ? d.transparent.filter((id) => id !== selected)
        : [...d.transparent, selected];
    });
  };
  const changeRegion = (region: Region) => {
    change((d) => (d.region = region));
    setModal(null);
    setMobileLibrary(false);
    setIsRotating(false);
  };
  const setCameraView = (v: string) => {
    setView(v);
    setIsRotating(false);
    scene.current?.view(v);
  };
  const onProgress = useCallback((value: number) => {
    setProgress(value);
    if (value < 100) {
      setLoading(true);
      setError("");
    }
  }, []);
  const onReady = useCallback((count: number) => {
    setLoading(false);
    setMeshCount(count);
  }, []);
  const onError = useCallback((message: string) => {
    setError(message);
    setLoading(false);
  }, []);
  useEffect(() => {
    localStorage.setItem("body-favorites", JSON.stringify(favorites));
  }, [favorites]);
  useEffect(() => {
    if (selected && !catalog.some((s) => s.id === selected)) setSelected(null);
  }, [catalog, selected]);
  useEffect(() => {
    localStorage.setItem("body-notes", JSON.stringify(notes));
  }, [notes]);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        search.current?.focus();
        setSearchOpen(true);
        return;
      }
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      )
        return;
      if (event.key === "Escape") {
        setModal(null);
        setSearchOpen(false);
        setMobileLibrary(false);
        setMobileDetail(false);
        if (state.isolated) change((d) => (d.isolated = null));
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "z") {
        event.preventDefault();
        event.shiftKey ? redo() : undo();
      }
      if (event.key.toLowerCase() === "f") scene.current?.focus();
      if (event.key.toLowerCase() === "r") scene.current?.reset();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [change, redo, undo, state.isolated]);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (searchWrap.current && !searchWrap.current.contains(e.target as Node))
        setSearchOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const popular = catalog.filter(
    (s) => s.system === activeSystem && (!s.sex || s.sex === state.sex),
  );
  const common = popular.filter(
    (s) =>
      /sternocostal part of pectoralis|acromial part of deltoid|long head of biceps brachii|rectus abdominis|rectus femoris|latissimus dorsi/.test(
        s.en.toLowerCase().replace(/left |right /g, ""),
      ) && s.side === "left",
  );
  const curated = common.length
    ? common.slice(0, 6)
    : popular.filter((s) => s.side !== "right").slice(0, 7);
  const switchSex = (sex: "male" | "female") => {
    if (state.sex === sex) return;
    change((d) => {
      d.sex = sex;
      d.hidden = [];
      d.isolated = null;
    });
    setSelected(null);
    setIsRotating(false);
    scene.current?.reset();
  };
  const learnAtlas = (id: System) => {
    showSystem(id, true);
    setModal(null);
    setSelected(null);
    setIsRotating(false);
    scene.current?.reset();
  };
  const pronounce = () => {
    if (!structure) return;
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
      const text = new SpeechSynthesisUtterance(structure.en);
      text.lang = "en-US";
      text.rate = 0.8;
      speechSynthesis.speak(text);
    } else notify("当前浏览器暂不支持发音");
  };
  return (
    <div className="application">
      <header className="app-header">
        <button className="brand" onClick={reset} aria-label="返回初始解剖模型">
          <span className="brand-mark">
            <StructureMark />
          </span>
          <span className="wordmark">
            人体结构探索
            <small>ANATOMY EXPLORER</small>
          </span>
        </button>
        <nav className="primary-nav" aria-label="主要导航">
          <button
            className={!modal ? "selected" : ""}
            onClick={() => setModal(null)}
          >
            3D 解剖
          </button>
          <button
            className={modal === "regions" ? "selected" : ""}
            onClick={() => setModal("regions")}
          >
            局部解剖
          </button>
          <button
            className={modal === "atlas" ? "selected" : ""}
            onClick={() => setModal("atlas")}
          >
            学习图谱
          </button>
          <button
            className={modal === "favorites" ? "selected" : ""}
            onClick={() => setModal("favorites")}
          >
            我的收藏<span className="nav-count">{favorites.length}</span>
          </button>
        </nav>
        <div className="global-search" ref={searchWrap}>
          <Search size={17} />
          <input
            ref={search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) openStructure(results[0]);
              if (e.key === "Escape") setSearchOpen(false);
            }}
            placeholder="搜索解剖结构、器官…"
            aria-label="搜索解剖结构"
          />
          <kbd>⌘ K</kbd>
          {query && (
            <button
              className="search-clear"
              aria-label="清空搜索"
              onClick={() => setQuery("")}
            >
              <X size={14} />
            </button>
          )}
          {searchOpen && (
            <div className="search-popover">
              <div className="search-caption">
                {query
                  ? `搜索结果 · ${results.length}${results.length === 24 ? "+" : ""}`
                  : "快速查找结构"}
              </div>
              {query ? (
                results.length ? (
                  results.map((s) => (
                    <button
                      key={s.id}
                      className="search-result"
                      onClick={() => openStructure(s)}
                    >
                      <span
                        className="result-system"
                        style={{
                          color: SYSTEMS.find((x) => x.id === s.system)?.color,
                        }}
                      >
                        <Layers size={17} />
                      </span>
                      <span>
                        <strong>
                          {s.zh} <small>{SIDE_NAMES[s.side]}</small>
                        </strong>
                        <em>{s.en}</em>
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))
                ) : (
                  <div className="empty-search">
                    <Search size={26} />
                    <p>没有找到“{query}”</p>
                    <small>试试中文名称，或英文解剖名称</small>
                  </div>
                )
              ) : (
                <>
                  <div className="quick-search">
                    {["胸大肌", "三角肌", "心脏", "股骨", "大脑", "肺"].map(
                      (q) => (
                        <button key={q} onClick={() => setQuery(q)}>
                          {q}
                        </button>
                      ),
                    )}
                  </div>
                  <p className="search-hint">
                    支持中英文搜索 · 按 Enter 选择第一个结果
                  </p>
                </>
              )}
            </div>
          )}
        </div>
        <div className="header-actions">
          <IconButton
            icon={CircleHelp}
            label="使用帮助"
            onClick={() => setModal("help")}
          />
          <span className="header-separator" />
          <button
            className="profile"
            title="查看本机学习记录"
            aria-label="查看本机学习记录"
            onClick={() => setModal("favorites")}
          >
            学
          </button>
        </div>
      </header>
      <div className={`app-body ${collapsed ? "library-collapsed" : ""}`}>
        <aside className="navigation-rail" aria-label="工作区">
          <div className="rail-top">
            <IconButton
              icon={Box}
              label="三维解剖工作区"
              active={!modal}
              onClick={() => setModal(null)}
            />
            <IconButton
              icon={BookOpen}
              label="打开学习图谱"
              active={modal === "atlas"}
              onClick={() => setModal("atlas")}
            />
            <IconButton
              icon={Bookmark}
              label="打开我的收藏"
              active={modal === "favorites"}
              onClick={() => setModal("favorites")}
            />
            <div className="rail-divider" />
            <IconButton
              icon={ClipboardList}
              label="查看结构笔记"
              onClick={() => {
                setDetailTab("notes");
                setMobileDetail(true);
              }}
            />
          </div>
          <div className="rail-bottom">
            <IconButton
              icon={Info}
              label="数据来源与关于"
              onClick={() => setModal("about")}
            />
            <span className="rail-version">H5</span>
          </div>
        </aside>
        {mobileLibrary && (
          <div
            className="mobile-scrim"
            onClick={() => setMobileLibrary(false)}
          />
        )}
        <aside
          className={`library-panel ${mobileLibrary ? "mobile-open" : ""}`}
        >
          <div className="library-title">
            <div>
              <span className="eyebrow">ANATOMY LIBRARY</span>
              <h2>解剖资源库</h2>
            </div>
            <IconButton
              icon={ChevronLeft}
              label="收起资源库"
              onClick={() => {
                setCollapsed(true);
                setMobileLibrary(false);
              }}
            />
          </div>
          <div className="library-tabs">
            <button
              className={libraryTab === "systems" ? "active" : ""}
              onClick={() => setLibraryTab("systems")}
            >
              人体系统
            </button>
            <button
              className={libraryTab === "structures" ? "active" : ""}
              onClick={() => setLibraryTab("structures")}
            >
              结构目录<span>{catalog.length}</span>
            </button>
          </div>
          <div className="library-scroll">
            {libraryTab === "systems" ? (
              <>
                <div className="section-label">
                  <span>按系统浏览</span>
                  <span>{SYSTEMS.length} 个系统</span>
                </div>
                <div className="systems-list">
                  {SYSTEMS.map((system) => {
                    const Icon = icons[system.id];
                    return (
                      <div
                        key={system.id}
                        className={`system-row ${activeSystem === system.id ? "current" : ""} ${state.systems[system.id] ? "enabled" : ""}`}
                      >
                        <button
                          className="system-select"
                          onClick={() => {
                            setActiveSystem(system.id);
                            if (!state.systems[system.id])
                              showSystem(system.id, true);
                          }}
                        >
                          <span
                            className="system-icon"
                            style={{
                              color: system.color,
                              background: `${system.color}13`,
                            }}
                          >
                            <Icon size={24} strokeWidth={1.45} />
                          </span>
                          <span className="system-name">
                            <strong>{system.label}</strong>
                            <small>{system.en}</small>
                          </span>
                        </button>
                        <button
                          className="visibility-button"
                          aria-label={`${state.systems[system.id] ? "隐藏" : "显示"}${system.label}`}
                          title={`${state.systems[system.id] ? "隐藏" : "显示"}${system.label}`}
                          aria-pressed={state.systems[system.id]}
                          onClick={() => showSystem(system.id)}
                        >
                          {state.systems[system.id] ? (
                            <Eye size={16} />
                          ) : (
                            <EyeOff size={16} />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="sidebar-rule" />
                <div className="section-label">
                  <span>常用结构</span>
                  <button onClick={() => setLibraryTab("structures")}>
                    全部 <ChevronRight size={12} />
                  </button>
                </div>
                <div className="common-structures">
                  {curated.map((s) => (
                    <button
                      key={s.id}
                      className={selected === s.id ? "selected" : ""}
                      onClick={() => openStructure(s)}
                    >
                      <span className="tree-node" />
                      <span>{s.zh.replace(/（.*）/, "")}</span>
                      <small>
                        {SIDE_NAMES[s.side] === "正中"
                          ? ""
                          : SIDE_NAMES[s.side]}
                      </small>
                      <ChevronRight size={12} />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="directory-filter">
                  <label htmlFor="system-filter">筛选系统</label>
                  <select
                    id="system-filter"
                    value={activeSystem}
                    onChange={(e) => setActiveSystem(e.target.value as System)}
                  >
                    {SYSTEMS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} · {counts[s.id] || 0}
                      </option>
                    ))}
                  </select>
                </div>
                {REGIONS.filter((r) => r.id !== "all").map((region) => {
                  const entries = popular.filter((s) => s.region === region.id);
                  if (!entries.length) return null;
                  return (
                    <details
                      className="structure-group"
                      key={region.id}
                      open={region.id === "torso"}
                    >
                      <summary>
                        <ChevronRight size={13} />
                        {region.label}
                        <span>{entries.length}</span>
                      </summary>
                      {entries.map((s) => (
                        <button
                          key={s.id}
                          title={s.en}
                          className={selected === s.id ? "selected" : ""}
                          onClick={() => openStructure(s)}
                        >
                          <span>{s.zh}</span>
                          <small>{SIDE_NAMES[s.side]}</small>
                        </button>
                      ))}
                    </details>
                  );
                })}
              </>
            )}
          </div>
          <div className="library-tip">
            <span>
              <BookOpen size={18} />
            </span>
            <div>
              <strong>每一次探索，都更了解自己</strong>
              <small>从一个结构，认识整个身体</small>
            </div>
            <ArrowUpRight size={15} />
          </div>
          <button className="library-source" onClick={() => setModal("about")}>
            <span className="status-dot" />
            开放解剖数据 · 来源与授权 <ArrowUpRight size={11} />
          </button>
        </aside>
        <main className="main-workspace">
          <div className="workspace-heading">
            <div className="workspace-name">
              {collapsed && (
                <IconButton
                  icon={Menu}
                  label="展开资源库"
                  onClick={() => setCollapsed(false)}
                />
              )}
              <button
                className="mobile-library-button"
                onClick={() => setMobileLibrary(true)}
                aria-label="打开人体系统"
              >
                <Menu size={20} />
              </button>
              <div>
                <div className="breadcrumbs">
                  解剖学习 <ChevronRight size={11} /> 系统解剖
                </div>
                <h1>
                  3D 人体解剖 <span>探索人体的每一层</span>
                </h1>
              </div>
            </div>
            <div className="workspace-heading-right">
              <span className="model-status">
                <span
                  className={loading ? "status-dot yellow" : "status-dot"}
                />
                {loading ? "正在加载模型" : "模型已就绪"}
              </span>
              <button
                className="outline-button"
                onClick={() => {
                  setExportImage(scene.current?.screenshot() || "");
                }}
                disabled={loading || !!error}
              >
                <ArrowDownToLine size={15} />
                <span>导出视图</span>
              </button>
            </div>
          </div>
          <div className="workspace-content">
            <section className="stage" aria-label="三维解剖浏览器">
              <div className="stage-meta">
                <span className="model-badge">
                  <Box size={13} /> 实时三维
                </span>
                <span>标准解剖位</span>
                <span className="tiny-dot" />
                <span>{state.sex === "male" ? "成年男性" : "成年女性"}</span>
              </div>
              <div className="stage-top-controls">
                <div className="sex-toggle">
                  <button
                    className={state.sex === "male" ? "active" : ""}
                    onClick={() => switchSex("male")}
                  >
                    ♂ <span>男性</span>
                  </button>
                  <button
                    className={state.sex === "female" ? "active" : ""}
                    onClick={() => switchSex("female")}
                  >
                    ♀ <span>女性</span>
                  </button>
                </div>
                <button
                  className="region-select"
                  onClick={() => setModal("regions")}
                >
                  {REGIONS.find((r) => r.id === state.region)?.label}
                  <ChevronDown size={13} />
                </button>
              </div>
              <AnatomyCanvas
                ref={scene}
                state={state}
                selected={selected}
                onSelect={selectStructure}
                onProgress={onProgress}
                onReady={onReady}
                onError={onError}
                onLabels={setLabels}
                onHover={setHover}
              />
              <div className="stage-watermark">
                <span>HUMAN</span>
                <span>ANATOMY</span>
              </div>
              <div className="anatomy-labels" aria-hidden="true">
                {!loading &&
                  labels
                    .filter((l) => l.visible)
                    .map((label) => (
                      <div
                        key={label.id}
                        className={`anatomy-label ${label.id === selected ? "is-selected" : ""} ${label.x > 190 ? "label-right" : "label-left"}`}
                        style={{ left: label.x, top: label.y }}
                      >
                        <i />
                        <span className="label-line" />
                        <button
                          tabIndex={-1}
                          onClick={() => selectStructure(label.id)}
                        >
                          {BY_ID[label.id]?.zh.replace(/（.*）/, "")}
                          <small>
                            {label.id === selected
                              ? "已选中"
                              : SIDE_NAMES[BY_ID[label.id]?.side]}
                          </small>
                        </button>
                      </div>
                    ))}
              </div>
              <div className="stage-tools">
                <IconButton
                  icon={MousePointer2}
                  label="点选模型以查看结构"
                  active
                  onClick={() => notify("点击人体上的任意结构，查看解剖详情")}
                />
                <span />
                <IconButton
                  icon={EyeOff}
                  label="隐藏选中结构"
                  onClick={hide}
                  disabled={!selected}
                />
                <IconButton
                  icon={ScanLine}
                  label="单独显示选中结构"
                  onClick={isolate}
                  active={!!state.isolated}
                  disabled={!selected}
                />
                <IconButton
                  icon={Layers}
                  label="选中结构透明显示"
                  onClick={transparent}
                  active={!!selected && state.transparent.includes(selected)}
                  disabled={!selected}
                />
                <span />
                <IconButton
                  icon={Scissors}
                  label="切面观察"
                  onClick={() => change((d) => (d.clipping = !d.clipping))}
                  active={state.clipping}
                />
              </div>
              <div className="orientation">
                <button
                  className="orientation-top"
                  onClick={() => setCameraView("back")}
                  title="切换后面观"
                >
                  后
                </button>
                <div>
                  <button
                    onClick={() => setCameraView("right")}
                    title="切换右侧面观"
                  >
                    右
                  </button>
                  <button
                    className="orientation-front"
                    onClick={() => setCameraView("front")}
                    title="切换前面观"
                  >
                    <Box size={24} strokeWidth={1} />
                    <b>
                      {
                        (
                          {
                            front: "前",
                            back: "后",
                            left: "左",
                            right: "右",
                          } as Record<string, string>
                        )[view]
                      }
                    </b>
                  </button>
                  <button
                    onClick={() => setCameraView("left")}
                    title="切换左侧面观"
                  >
                    左
                  </button>
                </div>
                <span>方向导航</span>
              </div>
              {state.clipping && (
                <div className="clip-control">
                  <label htmlFor="clip-height">
                    <Scissors size={13} />
                    横断切面
                    <span>{Math.round((state.clipHeight / 1.8) * 100)}%</span>
                  </label>
                  <input
                    id="clip-height"
                    aria-label="切面高度"
                    type="range"
                    min="0.05"
                    max="1.82"
                    step=".01"
                    value={state.clipHeight}
                    onChange={(e) =>
                      change((d) => (d.clipHeight = Number(e.target.value)))
                    }
                  />
                </div>
              )}
              {state.isolated && (
                <button
                  className="isolate-badge"
                  onClick={() => change((d) => (d.isolated = null))}
                >
                  <ScanLine size={14} />
                  单独显示中
                  <X size={14} />
                </button>
              )}
              <div className="zoom-tools">
                <IconButton
                  icon={Plus}
                  label="放大模型"
                  onClick={() => scene.current?.zoom(1)}
                />
                <IconButton
                  icon={Minus}
                  label="缩小模型"
                  onClick={() => scene.current?.zoom(-1)}
                />
                <span />
                <IconButton
                  icon={Maximize2}
                  label="适应全身视图"
                  onClick={() => {
                    scene.current?.reset();
                    change((d) => (d.region = "all"));
                  }}
                />
                <IconButton
                  icon={RotateCw}
                  label="自动旋转"
                  active={isRotating}
                  onClick={() =>
                    setIsRotating(scene.current?.rotate() || false)
                  }
                />
              </div>
              <div className="layer-dock">
                <div className="layer-dock-heading">
                  <span>
                    <Layers size={16} />
                    解剖层级
                  </span>
                  <small>
                    {["骨骼层", "深层肌肉", "浅层肌肉"][state.depth]}
                  </small>
                </div>
                <div className="layer-segments">
                  {[
                    { value: 0, label: "骨骼" },
                    { value: 1, label: "深层" },
                    { value: 2, label: "浅层" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      className={state.depth === item.value ? "active" : ""}
                      onClick={() =>
                        change((d) => {
                          d.depth = item.value;
                          d.systems.skeleton = true;
                          d.systems.muscles = item.value > 0;
                          d.isolated = null;
                        })
                      }
                    >
                      <span className={`layer-dot layer-dot-${item.value}`} />
                      {item.label}
                      {item.value === state.depth && <Check size={12} />}
                    </button>
                  ))}
                </div>
                <div className="opacity-control">
                  <label htmlFor="opacity">表层透明度</label>
                  <input
                    id="opacity"
                    aria-label="表层不透明度"
                    type="range"
                    min=".05"
                    max="1"
                    step=".05"
                    value={state.opacity}
                    onChange={(e) =>
                      change((d) => (d.opacity = Number(e.target.value)))
                    }
                  />
                  <span>{Math.round(state.opacity * 100)}%</span>
                </div>
              </div>
              <div className="canvas-footer">
                <div className="history-tools">
                  <IconButton
                    icon={Undo2}
                    label="撤销"
                    disabled={history.index === 0}
                    onClick={undo}
                  />
                  <IconButton
                    icon={Redo2}
                    label="重做"
                    disabled={history.index === history.items.length - 1}
                    onClick={redo}
                  />
                  <span />
                  <IconButton
                    icon={RotateCcw}
                    label="重置解剖视图"
                    onClick={reset}
                  />
                </div>
                <div className="gesture-hint">
                  <MousePointer2 size={12} />
                  <span>拖动旋转</span>
                  <i />
                  <span>右键平移</span>
                  <i />
                  <span>滚轮缩放</span>
                </div>
                <button
                  className={`labels-toggle ${state.labels ? "active" : ""}`}
                  aria-pressed={state.labels}
                  onClick={() => change((d) => (d.labels = !d.labels))}
                >
                  <span>Aa</span>标注 <span className="mini-switch" />
                </button>
              </div>
              {hover && !loading && (
                <div className="hover-name">
                  {BY_ID[hover]?.zh}
                  <span>{SIDE_NAMES[BY_ID[hover]?.side]}</span>
                </div>
              )}
              <div className="stage-data">
                <span className="status-dot" />
                {visibleCount} 个结构可见<span>·</span>
                {meshCount ? `${catalog.length} 个结构` : "准备中"}
              </div>
              {(loading || error) && (
                <div className="loading-screen">
                  {error ? (
                    <>
                      <CircleHelp size={35} />
                      <h3>模型暂时无法加载</h3>
                      <p>{error}</p>
                      <button
                        className="primary-button"
                        onClick={() => window.location.reload()}
                      >
                        重新加载
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="loading-body">
                        <StructureMark />
                      </div>
                      <h3>正在构建你的解剖空间</h3>
                      <p>加载高清三维人体模型</p>
                      <div className="loading-bar">
                        <span style={{ width: `${progress}%` }} />
                      </div>
                      <small>{progress}%</small>
                    </>
                  )}
                </div>
              )}
              <button
                className="mobile-detail-button"
                onClick={() => setMobileDetail(true)}
              >
                <Info size={16} />
                {structure ? structure.zh.replace(/（.*）/, "") : "结构详情"}
                <ChevronUp size={16} />
              </button>
            </section>
            <aside
              className={`detail-panel ${mobileDetail ? "mobile-detail-open" : ""}`}
              aria-label="结构详情"
            >
              <div className="detail-panel-heading">
                <span>
                  <Info size={14} />
                  结构详情
                </span>
                <IconButton
                  icon={X}
                  label="关闭结构详情"
                  onClick={() => {
                    setMobileDetail(false);
                    if (window.innerWidth > 900) setSelected(null);
                  }}
                />
              </div>
              {structure && article ? (
                <>
                  <div className="detail-identity">
                    <div className="detail-system-badge">
                      <Layers size={12} />
                      {SYSTEMS.find((s) => s.id === structure.system)?.label}
                      <span>·</span>
                      {SIDE_NAMES[structure.side]}
                    </div>
                    <div className="detail-name">
                      <h2>{structure.zh.replace(/（.*）/, "")}</h2>
                      <IconButton
                        icon={Bookmark}
                        label={
                          favorites.includes(structure.id)
                            ? "取消收藏结构"
                            : "收藏结构"
                        }
                        active={favorites.includes(structure.id)}
                        onClick={toggleFavorite}
                      />
                    </div>
                    <div className="english-name">
                      <span>{structure.en.replace(/^Left |^Right /, "")}</span>
                      <IconButton
                        icon={Volume2}
                        label="播放英文名称发音"
                        onClick={pronounce}
                      />
                    </div>
                    {structure.zh.includes("（") && (
                      <span className="detail-part">
                        {structure.zh.match(/（(.*)）/)?.[1]}
                      </span>
                    )}
                    <div className="detail-quick-actions">
                      <button onClick={() => scene.current?.focus()}>
                        <Focus size={14} />
                        聚焦
                      </button>
                      <button
                        className={state.isolated ? "active" : ""}
                        onClick={isolate}
                      >
                        <ScanLine size={14} />
                        单独显示
                      </button>
                      <button onClick={hide}>
                        <EyeOff size={14} />
                        隐藏
                      </button>
                    </div>
                  </div>
                  <div className="detail-tabs">
                    <button
                      className={detailTab === "overview" ? "active" : ""}
                      onClick={() => setDetailTab("overview")}
                    >
                      概览
                    </button>
                    <button
                      className={detailTab === "attachments" ? "active" : ""}
                      onClick={() => setDetailTab("attachments")}
                    >
                      解剖信息
                    </button>
                    <button
                      className={detailTab === "notes" ? "active" : ""}
                      onClick={() => setDetailTab("notes")}
                    >
                      学习笔记{notes[structure.id] && <i />}
                    </button>
                  </div>
                  <div
                    className="detail-scroll"
                    key={`${selected}-${detailTab}`}
                  >
                    {detailTab === "overview" ? (
                      <>
                        <section className="detail-section">
                          <h3>结构简介</h3>
                          <p>{article.intro}</p>
                        </section>
                        <div className="anatomy-location">
                          <StructureMark />
                          <div>
                            <small>解剖位置</small>
                            <strong>
                              {
                                REGIONS.find((r) => r.id === structure.region)
                                  ?.label
                              }
                              <ChevronRight size={11} />
                              {SIDE_NAMES[structure.side]}
                            </strong>
                          </div>
                          <span className="location-tag">
                            {structure.layer === "deep muscles"
                              ? "深层"
                              : structure.layer === "superficial muscles"
                                ? "浅层"
                                : "系统结构"}
                          </span>
                        </div>
                        <div className="knowledge-tip">
                          <div>
                            <Lightbulb size={16} />
                            <strong>观察提示</strong>
                          </div>
                          <p>{article.facts[0]}</p>
                        </div>
                      </>
                    ) : detailTab === "attachments" ? (
                      <>
                        <section className="detail-section">
                          <h3>结构信息</h3>
                          <dl className="metadata-list">
                            <div>
                              <dt>中文名称</dt>
                              <dd>{structure.zh}</dd>
                            </div>
                            <div>
                              <dt>英文名称</dt>
                              <dd>{structure.en}</dd>
                            </div>
                            <div>
                              <dt>所属系统</dt>
                              <dd>
                                {
                                  SYSTEMS.find((s) => s.id === structure.system)
                                    ?.label
                                }
                              </dd>
                            </div>
                            <div>
                              <dt>身体分区</dt>
                              <dd>
                                {
                                  REGIONS.find((r) => r.id === structure.region)
                                    ?.label
                                }
                              </dd>
                            </div>
                            <div>
                              <dt>所在侧别</dt>
                              <dd>{SIDE_NAMES[structure.side]}</dd>
                            </div>
                          </dl>
                        </section>
                        <section className="detail-section">
                          <h3>观察提示</h3>
                          {article.facts.map((f) => (
                            <p className="observation-fact" key={f}>
                              {f}
                            </p>
                          ))}
                        </section>
                      </>
                    ) : (
                      <div className="notes-editor">
                        <div>
                          <StickyNote size={17} />
                          <h3>我的结构笔记</h3>
                        </div>
                        <p>记录观察、疑问与学习心得。</p>
                        <textarea
                          aria-label="当前结构的学习笔记"
                          placeholder="例如，记录当前视角、相邻结构和待查证的问题…"
                          value={notes[structure.id] || ""}
                          onChange={(e) =>
                            setNotes((old) => ({
                              ...old,
                              [structure.id]: e.target.value,
                            }))
                          }
                        />
                        <span>
                          <Check size={12} />
                          笔记自动保存在当前浏览器
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="detail-bottom">
                    <BookOpen size={14} />
                    <span>理解结构，连接知识</span>
                    <button onClick={() => setModal("about")}>
                      资料来源
                      <ArrowUpRight size={11} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="detail-empty">
                  <div>
                    <MousePointer2 size={30} />
                  </div>
                  <h3>从一个结构开始</h3>
                  <p>
                    点击模型，或搜索解剖名称
                    <br />
                    查看结构详情与学习笔记
                  </p>
                  <button
                    className="outline-button"
                    onClick={() => {
                      search.current?.focus();
                      setSearchOpen(true);
                    }}
                  >
                    <Search size={14} />
                    搜索结构
                  </button>
                </div>
              )}
            </aside>
          </div>
          <footer className="app-footer">
            <span>
              人体结构探索 <i /> ANATOMY EXPLORER
            </span>
            <span>
              发现结构之美，理解生命之妙
              <button onClick={() => setModal("help")}>
                <CircleHelp size={12} />
                操作指南
              </button>
            </span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className={`modal modal-${modal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  {
                    (
                      {
                        atlas: "EXPLORE THE HUMAN BODY",
                        favorites: "MY LEARNING COLLECTION",
                        help: "A LITTLE GUIDANCE",
                        about: "BUILT ON OPEN KNOWLEDGE",
                        regions: "EXPLORE BY REGION",
                      } as Record<string, string>
                    )[modal]
                  }
                </span>
                <h2 id="modal-title">
                  {
                    (
                      {
                        atlas: "从系统出发，认识人体",
                        favorites: "我的学习收藏",
                        help: "让每一次探索更顺手",
                        about: "关于这个解剖空间",
                        regions: "聚焦你想了解的部位",
                      } as Record<string, string>
                    )[modal]
                  }
                </h2>
              </div>
              <IconButton
                icon={X}
                label="关闭弹窗"
                onClick={() => setModal(null)}
              />
            </div>
            {modal === "atlas" && (
              <>
                <p className="modal-intro">
                  从宏观到微观，从整体到局部。选择一个人体系统开始探索。
                </p>
                <div className="atlas-grid">
                  {SYSTEMS.map((system) => {
                    const Icon = icons[system.id];
                    return (
                      <button
                        key={system.id}
                        className="atlas-card"
                        onClick={() => learnAtlas(system.id)}
                        style={
                          {
                            "--system-color": system.color,
                          } as React.CSSProperties
                        }
                      >
                        <span className="atlas-art">
                          <Accessibility />
                          <Icon size={36} strokeWidth={1} />
                        </span>
                        <strong>
                          {system.label}
                          <ArrowUpRight size={17} />
                        </strong>
                        <small>{system.description}</small>
                        <em>{system.en}</em>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {modal === "regions" && (
              <>
                <p className="modal-intro">
                  选择身体分区，自动调整观察视角。拖动模型，探索更多空间关系。
                </p>
                <div className="region-grid">
                  {REGIONS.map((r) => (
                    <button
                      key={r.id}
                      className={`region-card ${state.region === r.id ? "active" : ""}`}
                      onClick={() => changeRegion(r.id)}
                    >
                      <div className={`region-human region-${r.id}`}>
                        <Accessibility />
                        <span />
                      </div>
                      <strong>{r.label}</strong>
                      <small>{r.en}</small>
                      {state.region === r.id && <Check size={15} />}
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === "favorites" && (
              <>
                <p className="modal-intro">
                  把重要的结构留在这里，下一次从熟悉的地方出发。
                  <span className="local-label">保存在本机</span>
                </p>
                <div className="favorites-list">
                  {favorites.length ? (
                    favorites
                      .filter((id) => BY_ID[id])
                      .map((id) => {
                        const s = BY_ID[id];
                        const Icon = icons[s.system];
                        return (
                          <div className="favorite-row" key={id}>
                            <span className="favorite-icon">
                              <Icon size={23} />
                            </span>
                            <button onClick={() => openStructure(s)}>
                              <strong>
                                {s.zh}
                                <small>{SIDE_NAMES[s.side]}</small>
                              </strong>
                              <span>{s.en}</span>
                              {notes[id] && (
                                <em>
                                  <StickyNote size={11} />
                                  {notes[id].slice(0, 50)}
                                </em>
                              )}
                            </button>
                            <button
                              className="remove-favorite"
                              aria-label={`取消收藏${s.zh}`}
                              onClick={() =>
                                setFavorites((old) =>
                                  old.filter((x) => x !== id),
                                )
                              }
                            >
                              <Bookmark size={18} fill="currentColor" />
                            </button>
                            <button
                              className="icon-button"
                              aria-label={`打开${s.zh}`}
                              onClick={() => openStructure(s)}
                            >
                              <ArrowUpRight size={18} />
                            </button>
                          </div>
                        );
                      })
                  ) : (
                    <div className="empty-state">
                      <Bookmark size={35} />
                      <h3>收藏你的第一个结构</h3>
                      <p>在结构详情中点击书签，就能在这里找到它。</p>
                    </div>
                  )}
                </div>
                <div className="favorites-footer">
                  <Bookmark size={14} />
                  {favorites.length} 个收藏<span>·</span>
                  <StickyNote size={14} />
                  {Object.values(notes).filter(Boolean).length} 条学习笔记
                </div>
              </>
            )}
            {modal === "help" && (
              <>
                <p className="modal-intro">
                  用自然的交互，直观地理解人体的每一层。
                </p>
                <div className="help-grid">
                  {[
                    {
                      icon: MousePointer2,
                      title: "旋转与平移",
                      text: "按住鼠标左键拖动旋转，右键拖动平移。手机单指旋转，双指平移。",
                      key: "拖动",
                    },
                    {
                      icon: Search,
                      title: "缩放与聚焦",
                      text: "滚轮或双指捏合缩放。选中一个结构后，点击「聚焦」近距离观察。",
                      key: "F",
                    },
                    {
                      icon: Layers,
                      title: "逐层解剖",
                      text: "用下方层级切换骨骼、深层与浅层肌肉，调整透明度观察遮挡关系。",
                      key: "层级",
                    },
                    {
                      icon: Undo2,
                      title: "随时回到上一步",
                      text: "隐藏、透明、隔离和系统切换都支持撤销。点击重置恢复初始状态。",
                      key: "⌘ Z",
                    },
                    {
                      icon: Scissors,
                      title: "探索切面",
                      text: "点击剪刀开启横断切面，拖动滑块调整高度，观察模型的截取位置。",
                      key: "切面",
                    },
                    {
                      icon: Bookmark,
                      title: "积累你的知识",
                      text: "收藏常用结构，写下学习笔记。内容自动保存在当前浏览器中。",
                      key: "收藏",
                    },
                  ].map((item) => (
                    <div key={item.title} className="help-item">
                      <item.icon size={24} />
                      <h3>
                        {item.title}
                        <kbd>{item.key}</kbd>
                      </h3>
                      <p>{item.text}</p>
                    </div>
                  ))}
                </div>
                <div className="help-bottom">
                  <Info size={15} />
                  搜索支持中文和英文名称，按 ⌘ / Ctrl + K 随时开始。
                </div>
              </>
            )}
            {modal === "about" && (
              <div className="about-content">
                <div className="about-brand">
                  <span className="brand-mark">
                    <StructureMark />
                  </span>
                  <div>
                    <strong>人体结构探索 · Anatomy Explorer</strong>
                    <span>开放源码 · 三维人体浏览</span>
                  </div>
                </div>
                <p>
                  使用开放授权的三维模型，提供结构检索、分层观察与学习笔记。前端代码采用 MIT 许可，模型和衍生目录分别遵循各自的 Creative Commons 许可。
                </p>
                <h3>模型与数据来源</h3>
                <a
                  href="https://github.com/Charleeh/ecorche"
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>
                    Écorché <ArrowUpRight size={14} />
                  </strong>
                  <span>634 个骨骼与肌肉结构 · CC BY-SA 4.0</span>
                </a>
                <p className="attribution">
                  Based on BodyParts3D, © The Database Center for Life Science,
                  CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0.
                </p>
                <a
                  href="https://github.com/MervinR07/open-anatomy-3d"
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>
                    Open Anatomy 3D <ArrowUpRight size={14} />
                  </strong>
                  <span>男性与女性人体、内脏、血管和神经 · CC BY 4.0</span>
                </a>
                <p className="attribution">
                  Adapted from BodyParts3D (DBCLS), Human Reference Atlas /
                  HuBMAP (CC BY 4.0), and MakeHuman (CC0). 模型几何保持原样。
                </p>
                <a href="https://github.com/dongweiq/anatomy-explorer" target="_blank" rel="noreferrer">
                  <strong>GitHub 源代码 <ArrowUpRight size={14} /></strong>
                  <span>运行方式、数据清单与许可边界</span>
                </a>
                <a
                  href={`${import.meta.env.BASE_URL}credits.html`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>完整来源与许可 <ArrowUpRight size={14} /></strong>
                  <span>上游署名、许可全文及本项目使用说明</span>
                </a>
                <div className="about-note">
                  <Info size={17} />
                  <p>
                    用于解剖学习与可视化演示。部分细小结构保留英文名称，结构说明仅含模型分类与操作提示，暂不提供肌肉起止点或生理功能教材。切面功能为几何裁切显示，不适用于诊断或临床决策。
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      {exportImage && (
        <div className="modal-backdrop" onClick={() => setExportImage("")}>
          <section
            className="modal modal-export"
            role="dialog"
            aria-modal="true"
            aria-label="导出解剖视图"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">KEEP YOUR DISCOVERY</span>
                <h2>保存这一次发现</h2>
              </div>
              <IconButton
                icon={X}
                label="关闭导出预览"
                onClick={() => setExportImage("")}
              />
            </div>
            <p className="modal-intro">
              视图已生成为 PNG 图片。点击保存，或在手机上长按图片。
            </p>
            <img
              className="export-preview"
              src={exportImage}
              alt="已生成的解剖视图 PNG 预览"
            />
            <div className="export-actions">
              <span>包含模型来源署名</span>
              <a
                className="primary-button"
                href={exportImage}
                download="anatomy-explorer.png"
              >
                <ArrowDownToLine size={15} />
                保存 PNG 图片
              </a>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
