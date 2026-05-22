import { useState, useMemo } from "react";
import { DiffView as GitDiffView, DiffModeEnum } from "@git-diff-view/react";
import "@git-diff-view/react/styles/diff-view.css";
import { api, type FileChange, type Package } from "./api";

interface Props {
  changes: FileChange[];
  packages: Package[];
  viewMode: "side-by-side" | "unified";
  projectId: string | null;
}

export function DiffView({ changes, packages, viewMode, projectId }: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Map<string, string>>(new Map());
  const pkgMap = new Map(packages.map((p) => [p.id, p]));

  if (changes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-text-dim text-sm">
        <div className="text-center space-y-2">
          <div className="text-3xl opacity-20">∅</div>
          <div className="text-xs">no changes detected</div>
        </div>
      </div>
    );
  }

  const toggleExpand = async (key: string, change: FileChange) => {
    if (expanded.has(key)) {
      setExpanded((m) => { const n = new Map(m); n.delete(key); return n; });
    } else if (projectId) {
      const res = await api.getExpandedDiff(projectId, change.packageId, change.filePath);
      setExpanded((m) => new Map(m).set(key, res.diff));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {changes.map((change) => {
        const pkg = pkgMap.get(change.packageId);
        const key = `${change.packageId}-${change.filePath}`;
        const isCollapsed = collapsed.has(key);
        const isExpanded = expanded.has(key);
        const diffSource = isExpanded ? expanded.get(key)! : change.diff;

        const toggle = () => {
          const next = new Set(collapsed);
          if (isCollapsed) { next.delete(key); } else { next.add(key); }
          setCollapsed(next);
        };

        return (
          <section key={key} id={key} className="border border-border rounded-md overflow-hidden">
            <div
              onClick={toggle}
              className="flex items-center gap-2 px-3 py-1.5 bg-surface-2 border-b border-border cursor-pointer hover:bg-surface-2/80 select-none"
            >
              <span className="text-[10px] text-text-dim">{isCollapsed ? "▸" : "▾"}</span>
              <span className="text-xs font-semibold text-text flex-1">
                <span className="text-text-dim">{pkg?.alias || pkg?.name}/</span>{change.filePath}
              </span>
              {!isCollapsed && (
                <button
                  onClick={(e) => { e.stopPropagation(); toggleExpand(key, change); }}
                  className="text-[10px] px-1.5 py-0.5 border border-border rounded hover:border-accent hover:text-accent transition-colors text-text-dim"
                >
                  {isExpanded ? "3 lines" : "full file"}
                </button>
              )}
            </div>
            {!isCollapsed && diffSource && (
              <DiffContent diff={diffSource} viewMode={viewMode} />
            )}
          </section>
        );
      })}
    </div>
  );
}

function DiffContent({ diff, viewMode }: { diff: string; viewMode: "side-by-side" | "unified" }) {
  const data = useMemo(() => ({ hunks: [diff] }), [diff]);

  return (
    <GitDiffView
      data={data}
      diffViewMode={viewMode === "side-by-side" ? DiffModeEnum.Split : DiffModeEnum.Unified}
      diffViewTheme="dark"
      diffViewHighlight={false}
      diffViewWrap={false}
      diffViewFontSize={12}
    />
  );
}
