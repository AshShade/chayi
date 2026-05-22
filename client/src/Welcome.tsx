import { useState } from "react";

interface Props {
  onCreateProject: (name: string) => void;
}

export function Welcome({ onCreateProject }: Props) {
  const [name, setName] = useState("");

  const submit = () => {
    if (name.trim()) onCreateProject(name.trim());
  };

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center space-y-6 max-w-sm">
        <div className="space-y-2">
          <h1 className="font-ui text-2xl font-bold text-text tracking-tight">Chayi</h1>
          <p className="text-sm text-text-dim">Multi-repo live diff viewer</p>
        </div>

        <div className="space-y-3 pt-4">
          <p className="text-xs text-text-dim">Create a project to group your git repos</p>
          <div className="flex gap-2 justify-center">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="project name"
              className="bg-bg border border-border rounded px-3 py-2 text-sm text-text w-48 focus:border-accent focus:outline-none placeholder:text-text-dim"
            />
            <button
              onClick={submit}
              className="px-4 py-2 text-sm bg-accent text-bg rounded font-semibold hover:opacity-90 transition-opacity"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
