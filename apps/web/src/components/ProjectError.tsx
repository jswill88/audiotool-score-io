import { AlertTriangle, ExternalLink } from 'lucide-react';
import type { AppStatus } from '../types';

export function ProjectError({ status }: { status: AppStatus }) {
  return (
    <div className="panel-error" role="alert">
      <AlertTriangle size={15} aria-hidden="true" />
      <div>
        {status.message}
        {status.termsRequired && (
          <a
            className="terms-link"
            href="https://www.audiotool.com/"
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={0}
          >
            Open Audiotool
            <ExternalLink size={14} aria-hidden="true" />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </div>
  );
}
