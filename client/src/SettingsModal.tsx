import { useState, useEffect } from "react";
import { api, type AppSettings } from "./api";
import { Dialog, DialogContent, DialogTitle } from "./components/ui/dialog";
import { Button } from "./components/ui/button";
import { ArrowLeft } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsModal({ open, onOpenChange }: Props) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [view, setView] = useState<"settings" | "browse">("settings");
  const [browsePath, setBrowsePath] = useState("/");
  const [entries, setEntries] = useState<{ name: string; path: string; isDir: boolean }[]>([]);

  useEffect(() => {
    if (open) {
      api.getSettings().then(setSettings);
      setView("settings"); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [open]);

  const updateSetting = async (patch: Partial<AppSettings>) => {
    const updated = await api.updateSettings(patch);
    setSettings(updated);
  };

  const browse = async (p: string) => {
    const result = await api.browse(p);
    setBrowsePath(result.path);
    setEntries(result.entries);
  };

  const openBrowse = () => {
    const root = settings?.browseRoot === "~" ? "/home" : settings?.browseRoot || "/";
    browse(root);
    setView("browse");
  };

  const selectFolder = (path: string) => {
    updateSetting({ browseRoot: path });
    setView("settings");
  };

  if (!settings) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[70vh] flex flex-col">
        {view === "settings" ? (
          <>
            <DialogTitle className="font-ui text-sm font-semibold mb-4">Settings</DialogTitle>
            <div className="space-y-4">
              {/* Compare Base */}
              <div>
                <label className="text-[10px] text-text-dim uppercase tracking-wider block mb-1">Compare base</label>
                <div className="flex gap-2">
                  <Button variant={settings.compareBase === "HEAD" ? "default" : "outline"} size="sm" onClick={() => updateSetting({ compareBase: "HEAD" })}>HEAD</Button>
                  <Button variant={settings.compareBase === "stable-head" ? "default" : "outline"} size="sm" onClick={() => updateSetting({ compareBase: "stable-head" })}>Stable HEAD</Button>
                </div>
              </div>

              {/* Browse Root */}
              <div>
                <label className="text-[10px] text-text-dim uppercase tracking-wider block mb-1">Browse root</label>
                <div className="flex gap-2 items-center">
                  <input
                    value={settings.browseRoot}
                    onChange={(e) => updateSetting({ browseRoot: e.target.value })}
                    className="flex-1 bg-bg border border-border rounded px-2 py-1 text-xs text-text focus:border-accent focus:outline-none"
                  />
                  <Button variant="outline" size="sm" onClick={openBrowse}>Browse</Button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <Button variant="ghost" size="icon" onClick={() => setView("settings")}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <DialogTitle className="font-ui text-sm font-semibold">Select folder</DialogTitle>
            </div>
            <p className="text-[11px] text-text-dim mb-2 font-mono truncate">{browsePath}</p>
            <div className="overflow-y-auto flex-1 space-y-0.5">
              {browsePath !== "/" && (
                <div onClick={() => browse(browsePath.split("/").slice(0, -1).join("/") || "/")}
                  className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs hover:bg-surface-2 text-text-dim">← ..</div>
              )}
              {entries.filter(e => e.isDir).map((entry) => (
                <div key={entry.path} className="flex items-center gap-2 px-2 py-1.5 rounded text-xs cursor-pointer hover:bg-surface-2" onClick={() => browse(entry.path)}>
                  <span className="text-text-dim">▸</span>
                  <span className="flex-1 truncate">{entry.name}</span>
                  <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); selectFolder(entry.path); }}>Select</Button>
                </div>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
