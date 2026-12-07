"use client";
import { Component, type ReactNode } from "react";

/** Keeps the rest of the page usable if the 3D view fails (old GPU, lost WebGL context). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error("3D view crashed", err);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="stage__fallback" role="alert">
          <p>The 3D view could not load on this device.</p>
          <button className="btn btn--gold" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
