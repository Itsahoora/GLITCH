import { Link } from "react-router-dom";
import { ArrowLeft, Library } from "lucide-react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { buttonClassName } from "@/components/ui/Button";

export function NotFoundPage() {
  useDocumentTitle("404 — GLITCH");

  return (
    <div className="not-found">
      <div className="not-found__code" aria-hidden="true">
        404
      </div>
      <span className="eyebrow eyebrow--primary">Route corrupted</span>
      <h1>This reality does not exist</h1>
      <p>
        The page you requested was never instantiated — or the simulation dropped it. Return to the launcher or
        inspect the experiment archive.
      </p>
      <div className="not-found__actions">
        <Link to="/" className={buttonClassName({ variant: "primary" })}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to launcher
        </Link>
        <Link to="/library" className={buttonClassName({ variant: "ghost" })}>
          <Library size={15} aria-hidden="true" />
          Open library
        </Link>
      </div>
    </div>
  );
}
