import { Component, type ReactNode } from "react";
import { FailureNote } from "./FailureNote";
import { texts } from "./i18n/en";

/**
 * A screen that throws while drawing says so, instead of leaving the whole page blank (the user,
 * 2026-12-14: «ahora ni se carga la web, está toda en blanco»). The way out is Home: the route after
 * «#» is what reopened the failing screen.
 */
export class ScreenGuard extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }

  render() {
    if (this.state.error === null) return this.props.children;
    return (
      <main>
        <FailureNote message={texts.app.crashed(this.state.error)} />
        <button
          type="button"
          onClick={() => {
            location.hash = "";
            location.reload();
          }}
        >
          {texts.app.crashedHome}
        </button>
      </main>
    );
  }
}
