interface Props {
  projectName: string;
  onBrowse: () => void;
}

export function EmptyProject({ projectName, onBrowse }: Props) {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center space-y-4 max-w-sm">
        <div className="text-4xl opacity-20">📁</div>
        <div className="space-y-1">
          <h2 className="font-ui text-base font-semibold text-text">{projectName}</h2>
          <p className="text-xs text-text-dim">Add a git repository to start seeing diffs</p>
        </div>
        <button
          onClick={onBrowse}
          className="px-4 py-2 text-sm bg-accent text-bg rounded font-semibold hover:opacity-90 transition-opacity"
        >
          Browse filesystem
        </button>
      </div>
    </div>
  );
}
