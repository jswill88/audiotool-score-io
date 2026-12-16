import { useId } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import { ProjectError } from '../ProjectError';
import { SectionTitle } from '../SectionTitle';
import { ProjectList } from './ProjectList';
import type { AppStatus, AudiotoolProject, SelectedProject } from '../../types';
import './ProjectsPanel.css';

type ProjectsPanelProps = {
  inspectProject: (projectReference: string) => void | Promise<void>;
  loadProjects: () => void | Promise<void>;
  projectInput: string;
  projects: AudiotoolProject[];
  selectedProject: SelectedProject | null;
  setProjectInput: (value: string) => void;
  status: AppStatus;
};

export function ProjectsPanel({
  inspectProject,
  loadProjects,
  projectInput,
  projects,
  selectedProject,
  setProjectInput,
  status
}: ProjectsPanelProps) {
  const projectInputId = useId();
  const projectHelpId = useId();
  const isInspectingProject = status?.phase === 'loading' && status?.message === 'Inspecting tracks';

  return (
    <section className="sidebar-section grow-section project-panel">
      <SectionTitle icon={<Search size={17} />} title="Projects" />
      <div className="field-stack">
        <button
          className="command-button"
          type="button"
          tabIndex={0}
          onClick={loadProjects}
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span>Load projects</span>
        </button>
        <div className="input-row">
          <label className="visually-hidden" htmlFor={projectInputId}>
            Project URL or ID
          </label>
          <input
            id={projectInputId}
            value={projectInput}
            tabIndex={0}
            aria-describedby={projectHelpId}
            placeholder="Project URL or ID"
            onChange={(event) => setProjectInput(event.target.value)}
          />
          <span className="visually-hidden" id={projectHelpId}>
            Enter an Audiotool project URL, project ID, or projects resource name.
          </span>
          <button
            className="icon-button"
            type="button"
            tabIndex={0}
            title="Inspect project"
            aria-label="Inspect project"
            onClick={() => inspectProject(projectInput)}
            disabled={isInspectingProject}
          >
            {isInspectingProject
              ? <Loader2 className="spin" size={17} aria-hidden="true" />
              : <Search size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {status.phase === 'error' && status.area === 'projects' && (
        <ProjectError status={status} />
      )}
      <ProjectList
        inspectProject={inspectProject}
        projects={projects}
        selectedProject={selectedProject}
        status={status}
      />
    </section>
  );
}
