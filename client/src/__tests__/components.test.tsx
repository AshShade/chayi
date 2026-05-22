import { describe, test, expect } from "bun:test";
import { render, screen, fireEvent } from "@testing-library/react";
import { TooltipProvider } from "../components/ui/tooltip";
import { Welcome } from "../Welcome";
import { EmptyProject } from "../EmptyProject";
import { Sidebar } from "../Sidebar";
import { Header } from "../Header";

describe("Welcome", () => {
  test("renders title and input", () => {
    render(<Welcome onCreateProject={() => {}} />);
    expect(screen.getByText("Chayi")).toBeDefined();
    expect(screen.getByPlaceholderText("project name")).toBeDefined();
  });

  test("calls onCreateProject on submit", () => {
    let created = "";
    render(<Welcome onCreateProject={(n) => { created = n; }} />);
    const input = screen.getByPlaceholderText("project name") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "my-project" } });
    fireEvent.click(screen.getByText("Create"));
    expect(created).toBe("my-project");
  });

  test("does not submit empty name", () => {
    let called = false;
    render(<Welcome onCreateProject={() => { called = true; }} />);
    fireEvent.click(screen.getByText("Create"));
    expect(called).toBe(false);
  });
});

describe("EmptyProject", () => {
  test("renders project name and browse button", () => {
    render(<EmptyProject projectName="Test" onBrowse={() => {}} />);
    expect(screen.getByText("Test")).toBeDefined();
    expect(screen.getByText("Browse filesystem")).toBeDefined();
  });

  test("calls onBrowse when clicked", () => {
    let browsed = false;
    render(<EmptyProject projectName="Test" onBrowse={() => { browsed = true; }} />);
    fireEvent.click(screen.getByText("Browse filesystem"));
    expect(browsed).toBe(true);
  });
});

describe("Sidebar", () => {
  test("shows 'no packages added' when empty", () => {
    render(<Sidebar changes={[]} packages={[]} />);
    expect(screen.getByText("no packages added")).toBeDefined();
  });

  test("groups files by package", () => {
    const packages = [{ id: "p1", name: "pkg-a", path: "/a" }];
    const changes = [
      { packageId: "p1", filePath: "src/main.ts", changeType: "M" as const, diff: "" },
      { packageId: "p1", filePath: "src/util.ts", changeType: "A" as const, diff: "" },
    ];
    render(<TooltipProvider><Sidebar changes={changes} packages={packages} gitInfo={[]} /></TooltipProvider>);
    expect(screen.getByText("pkg-a")).toBeDefined();
    expect(screen.getByText("main.ts")).toBeDefined();
    expect(screen.getByText("util.ts")).toBeDefined();
  });
});

describe("Header", () => {
  const defaultProps = {
    projects: [{ id: "1", name: "Project A", packages: [] }],
    activeId: "1",
    setActiveId: () => {},
    onCreateProject: async () => {},
    viewMode: "side-by-side" as const,
    setViewMode: () => {},
  };

  test("renders Chayi brand", () => {
    render(<Header {...defaultProps} />);
    expect(screen.getByText("Chayi")).toBeDefined();
  });

  test("shows project in dropdown", () => {
    render(<Header {...defaultProps} />);
    expect(screen.getByText("Project A")).toBeDefined();
  });
});
