import { useState } from "react";
import type { Project } from "./api";
import { Button } from "./components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "./components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle } from "./components/ui/dialog";
import { ChevronDown, Plus, Settings } from "lucide-react";
import { SettingsModal } from "./SettingsModal";

interface Props {
  projects: Project[];
  activeId: string | null;
  setActiveId: (id: string) => void;
  onCreateProject: (name: string) => void;
  viewMode: "side-by-side" | "unified";
  setViewMode: (m: "side-by-side" | "unified") => void;
}

export function Header({ projects, activeId, setActiveId, onCreateProject, viewMode, setViewMode }: Props) {
  const [showNewProject, setShowNewProject] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newName, setNewName] = useState("");

  const activeProject = projects.find((p) => p.id === activeId);

  const handleCreate = () => {
    if (newName.trim()) {
      onCreateProject(newName.trim());
      setNewName("");
      setShowNewProject(false);
    }
  };

  return (
    <header className="flex items-center justify-between px-4 h-11 border-b border-border bg-surface shrink-0">
      {/* Left: Project selector */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            {activeProject?.name || "Select project"}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {projects.map((p) => (
            <DropdownMenuItem key={p.id} onClick={() => setActiveId(p.id)}>
              {p.name}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowNewProject(true)}>
            <Plus className="h-3 w-3 mr-1.5" /> New project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Center: Brand */}
      <h1 className="font-ui text-sm font-semibold tracking-wide text-accent select-none">Chayi</h1>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
        <div className="flex border border-border rounded overflow-hidden">
          <Button variant={viewMode === "side-by-side" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("side-by-side")} className="rounded-none">split</Button>
          <Button variant={viewMode === "unified" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("unified")} className="rounded-none">unified</Button>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} aria-label="Open settings">
          <Settings className="h-3.5 w-3.5" />
        </Button>
        <SettingsModal open={showSettings} onOpenChange={setShowSettings} />
      </div>

      {/* New Project Dialog */}
      <Dialog open={showNewProject} onOpenChange={setShowNewProject}>
        <DialogContent>
          <DialogTitle className="font-ui text-sm font-semibold mb-3">New Project</DialogTitle>
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            placeholder="Project name"
            className="w-full bg-bg border border-border rounded px-3 py-2 text-sm text-text focus:border-accent focus:outline-none placeholder:text-text-dim"
          />
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowNewProject(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
