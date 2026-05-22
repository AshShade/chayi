export interface AppSettings {
  compareBase: "HEAD" | "stable-head";
  wipPrefix: string;
  port: number;
  browseRoot: string;
}

export interface Package {
  id: string;
  name: string;
  path: string;
  alias?: string;
}

export interface Project {
  id: string;
  name: string;
  packages: Package[];
}

export interface Config {
  settings: AppSettings;
  projects: Project[];
}
