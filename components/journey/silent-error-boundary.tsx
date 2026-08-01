"use client";

import { Component, type ReactNode } from "react";

/**
 * Spec §9: "if the scene fails to init, it removes itself silently and
 * Day-4 Journey renders untouched." A broken decorative layer must never
 * take the accessible timeline down with it, and a render-phase throw
 * anywhere inside `JourneyStemScene` can only be caught by a boundary —
 * a try/catch in an effect does not see render errors.
 */
export class SilentErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[journey-stem-scene] disabled after a render error:", error);
    }
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
