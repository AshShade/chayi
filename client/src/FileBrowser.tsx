import { useState, useEffect } from "react";
import { api } from "./api";

interface Props {
  onSelect: (path: string) => void;
  onClose: () => void;
  initialPath?: string;
  addedPaths?: string[];
}

export function FileBrowser({ onSelect, onClose, initialPath = "/", addedPaths = [] }: Props) {
  const [path, setPath] = useState(initialPath);
  const [entries, setEntries] = useState<{ name: string; path: string; isDir: boolean }[]>([]);

  const browse = async (p: string) => {
    const result = await api.browse(p);
    setPath(result.path);
    setEntries(result.entries);
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { browse(initialPath); }, [initialPath]);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-surface border border-border rounded-lg p-5 w-[500px] max-h-[70vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-ui text-sm font-semibold">Add Git Repository</h2>
          <button onClick={onClose} className="text-text-dim hover:text-text text-lg">×</button>
        </div>
        <p className="text-[11px] text-text-dim mb-3 font-mono truncate">{path}</p>
        <div className="overflow-y-auto flex-1 space-y-0.5">
          {path !== "/" && (
            <div onClick={() => browse(path.split("/").slice(0, -1).join("/") || "/")}
              className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs hover:bg-surface-2 text-text-dim">← ..</div>
          )}
          {entries.map((entry) => (
            <div key={entry.path}
              className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs ${entry.isDir ? "cursor-pointer hover:bg-surface-2" : "text-text-dim opacity-50"}`}
              onClick={() => entry.isDir && browse(entry.path)}>
              <span className="text-text-dim">{entry.isDir ? "▸" : "·"}</span>
              <span className="flex-1 truncate">{entry.name}</span>
              {entry.isDir && (
                addedPaths.includes(entry.path)
                  ? <span className="px-1.5 py-0.5 text-[10px] text-green opacity-60">added</span>
                  : <button onClick={(e) => { e.stopPropagation(); onSelect(entry.path); }}
                      className="px-1.5 py-0.5 text-[10px] border border-border rounded hover:border-green hover:text-green transition-colors">add</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
