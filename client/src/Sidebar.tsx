import { useState, useRef, useEffect } from "react";
import type { FileChange, Package, GitInfo } from "./api";
import { Button } from "./components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "./components/ui/alert-dialog";
import { Tooltip, TooltipTrigger, TooltipContent } from "./components/ui/tooltip";
import { Plus, Trash2 } from "lucide-react";

interface Props {
  changes: FileChange[];
  packages: Package[];
  gitInfo?: GitInfo[];
  onRemovePackage?: (packageId: string) => void;
  onAddPackage?: () => void;
  onRenamePackage?: (packageId: string, alias: string) => void;
}

const TYPE_LABEL: Record<string, { text: string; color: string }> = {
  M: { text: "M", color: "text-yellow" },
  A: { text: "A", color: "text-green" },
  D: { text: "D", color: "text-red" },
  R: { text: "R", color: "text-accent" },
};

export function Sidebar({ changes, packages, gitInfo, onRemovePackage, onAddPackage, onRenamePackage }: Props) {
  const [removeTarget, setRemoveTarget] = useState<Package | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [expandedPkgs, setExpandedPkgs] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editingId) inputRef.current?.select(); }, [editingId]);

  const commitRename = (pkg: Package) => {
    const trimmed = editValue.trim();
    const newAlias = trimmed === pkg.name ? "" : trimmed;
    if (newAlias !== (pkg.alias || "")) onRenamePackage?.(pkg.id, newAlias);
    setEditingId(null);
  };

  const grouped = new Map<string, FileChange[]>();
  for (const c of changes) {
    const list = grouped.get(c.packageId) || [];
    list.push(c);
    grouped.set(c.packageId, list);
  }

  return (
    <aside className="w-56 min-w-56 border-r border-border bg-surface flex flex-col">
      <div className="flex-1 overflow-y-auto py-2">
      {packages.map((pkg) => {
        const files = grouped.get(pkg.id) || [];
        const displayName = pkg.alias || pkg.name;
        return (
          <div key={pkg.id} className="mb-3 group/pkg">
            <div className="px-3 py-1 text-[11px] font-semibold text-text-dim tracking-wider flex items-center justify-between">
              {editingId === pkg.id ? (
                <input
                  ref={inputRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => commitRename(pkg)}
                  onKeyDown={(e) => { if (e.key === "Enter") commitRename(pkg); if (e.key === "Escape") setEditingId(null); }}
                  className="bg-surface-2 border border-border rounded px-1 py-0 text-[11px] text-text w-full outline-none"
                />
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className="truncate cursor-default"
                      onDoubleClick={() => { setEditingId(pkg.id); setEditValue(displayName); }}
                    >
                      {displayName}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p className="font-mono">{pkg.path}</p>
                    <p className="text-[10px] opacity-60 mt-0.5">Double-click to rename</p>
                  </TooltipContent>
                </Tooltip>
              )}
              <span className="flex items-center gap-1 shrink-0 ml-1">
                <span className="text-[10px] font-normal opacity-60">{files.length}</span>
                {onRemovePackage && (
                  <button
                    onClick={() => setRemoveTarget(pkg)}
                    className="opacity-0 group-hover/pkg:opacity-60 hover:!opacity-100 hover:text-red transition-opacity p-0.5"
                    title="Remove package"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </span>
            </div>
            {(() => {
              const info = gitInfo?.find((i) => i.packageId === pkg.id);
              if (!info) return null;
              const expanded = expandedPkgs.has(pkg.id);
              return (
                <div className="px-3">
                  <button
                    onClick={() => setExpandedPkgs((s) => { const n = new Set(s); if (expanded) n.delete(pkg.id); else n.add(pkg.id); return n; })}
                    className="flex items-center gap-1 text-[10px] text-accent opacity-80 hover:opacity-100"
                  >
                    <span className="font-mono">⎇ {info.branch}</span>
                    <span className="opacity-50">{expanded ? "▾" : "▸"}</span>
                  </button>
                  {expanded && info.commits.length > 0 && (
                    <div className="mt-0.5 ml-2 border-l border-border pl-2">
                      {info.commits.map((c) => (
                        <div key={c.hash} className="text-[10px] text-text-dim truncate" title={`${c.hash} ${c.message}`}>
                          <span className="font-mono opacity-50">{c.hash.slice(0, 7)}</span> {c.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
            {files.map((f) => {
              const t = TYPE_LABEL[f.changeType] || TYPE_LABEL.M;
              return (
                <a
                  key={f.filePath}
                  href={`#${pkg.id}-${f.filePath}`}
                  className="flex items-center gap-2 px-3 py-0.5 text-xs text-text hover:bg-surface-2 transition-colors truncate group"
                  title={f.filePath}
                >
                  <span className={`${t.color} text-[10px] font-bold w-3 shrink-0`}>{t.text}</span>
                  <span className="truncate opacity-80 group-hover:opacity-100">{f.filePath.split("/").pop()}</span>
                </a>
              );
            })}
          </div>
        );
      })}
      {packages.length === 0 && (
        <div className="px-3 py-8 text-[11px] text-text-dim text-center">
          no packages added
        </div>
      )}
      </div>
      {onAddPackage && (
        <div className="px-3 py-2 border-t border-border shrink-0">
          <Button variant="ghost" size="sm" className="w-full justify-start gap-1.5 text-text-dim" onClick={onAddPackage}>
            <Plus className="h-3 w-3" /> Add package
          </Button>
        </div>
      )}

      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogTitle className="text-sm font-semibold text-text">Remove package</AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-text-dim mt-1">
            Remove <span className="font-medium text-text">{removeTarget?.alias || removeTarget?.name}</span> from this project? This won't delete any files.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2 mt-4">
            <AlertDialogCancel className="px-3 py-1.5 text-xs rounded border border-border text-text-dim hover:bg-surface-2">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="px-3 py-1.5 text-xs rounded bg-red text-white hover:opacity-90"
              onClick={() => { if (removeTarget && onRemovePackage) onRemovePackage(removeTarget.id); setRemoveTarget(null); }}
            >
              Remove
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}
