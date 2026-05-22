import { useEffect, useState, useRef } from "react";
import { api, type Project, type FileChange, type GitInfo } from "./api";
import { useWebSocket } from "./useWebSocket";
import { Welcome } from "./Welcome";
import { EmptyProject } from "./EmptyProject";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { DiffView } from "./DiffView";
import { FileBrowser } from "./FileBrowser";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [changes, setChanges] = useState<FileChange[]>([]);
  const [gitInfo, setGitInfo] = useState<GitInfo[]>([]);
  const [viewMode, setViewMode] = useState<"side-by-side" | "unified">("side-by-side");
  const [showBrowser, setShowBrowser] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [browseRoot, setBrowseRoot] = useState("~");

  const activeProject = projects.find((p) => p.id === activeId) || null;

  // Parallel initial fetches (async-parallel)
  useEffect(() => {
    Promise.all([api.getSettings(), api.getProjects()])
      .then(([settings, projects]) => {
        if (settings.browseRoot) setBrowseRoot(settings.browseRoot);
        setProjects(projects);
        if (projects.length > 0) setActiveId(projects[0].id);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (activeId) {
      api.getChanges(activeId).then(setChanges).catch(() => {});
      api.getGitInfo(activeId).then(setGitInfo).catch(() => {});
    }
  }, [activeId]);

  const activeIdRef = useRef(activeId);
  useEffect(() => { activeIdRef.current = activeId; }, [activeId]);

  useWebSocket((incoming: FileChange[]) => {
    setChanges(incoming);
    if (activeIdRef.current) api.getGitInfo(activeIdRef.current).then(setGitInfo).catch(() => {});
  });

  const createProject = async (name: string) => {
    const p = await api.createProject(name);
    setProjects((prev) => [...prev, p]);
    setActiveId(p.id);
  };

  const addPackage = async (path: string) => {
    if (!activeId) return;
    const { isGitRepo } = await api.isGitRepo(path);
    if (!isGitRepo) { alert("Not a git repository"); return; }
    const pkg = await api.addPackage(activeId, path);
    setProjects((prev) => prev.map((p) => p.id === activeId ? { ...p, packages: [...p.packages, pkg] } : p));
    api.getChanges(activeId).then(setChanges);
  };

  const removePackage = async (packageId: string) => {
    if (!activeId) return;
    await api.removePackage(activeId, packageId);
    setProjects((prev) => prev.map((p) => p.id === activeId ? { ...p, packages: p.packages.filter((pk) => pk.id !== packageId) } : p));
    if (activeId) api.getChanges(activeId).then(setChanges).catch(() => {});
  };

  const renamePackage = async (packageId: string, alias: string) => {
    if (!activeId) return;
    const updated = await api.renamePackage(activeId, packageId, alias);
    setProjects((prev) => prev.map((p) => p.id === activeId ? { ...p, packages: p.packages.map((pk) => pk.id === packageId ? updated : pk) } : p));
  };

  const openBrowser = async () => {
    const s = await api.getSettings();
    setBrowseRoot(s.browseRoot || "~");
    setShowBrowser(true);
  };

  if (!loaded) return null;

  if (projects.length === 0) {
    return (
      <div className="flex flex-col h-screen bg-bg">
        <Welcome onCreateProject={createProject} />
      </div>
    );
  }

  if (activeProject && activeProject.packages.length === 0 && !showBrowser) {
    return (
      <div className="flex flex-col h-screen bg-bg">
        <Header projects={projects} activeId={activeId} setActiveId={setActiveId} onCreateProject={createProject} viewMode={viewMode} setViewMode={setViewMode} />
        <EmptyProject projectName={activeProject.name} onBrowse={() => setShowBrowser(true)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-bg">
      <Header projects={projects} activeId={activeId} setActiveId={setActiveId} onCreateProject={createProject} viewMode={viewMode} setViewMode={setViewMode} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar changes={changes} packages={activeProject?.packages || []} gitInfo={gitInfo} onRemovePackage={removePackage} onRenamePackage={renamePackage} onAddPackage={openBrowser} />
        <DiffView changes={changes} packages={activeProject?.packages || []} viewMode={viewMode} projectId={activeId} />
      </div>
      {showBrowser && <FileBrowser onSelect={addPackage} onClose={() => setShowBrowser(false)} initialPath={browseRoot === "~" ? "/home" : browseRoot} addedPaths={activeProject?.packages.map(p => p.path) || []} />}
    </div>
  );
}
