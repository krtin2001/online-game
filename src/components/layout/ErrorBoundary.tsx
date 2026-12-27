import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(error: unknown) {
    console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto grid min-h-[70dvh] max-w-md place-items-center p-6 text-center">
        <div>
          <h1 className="text-3xl">This room didn’t load</h1>
          <p className="mt-3 text-mute">Your progress is safe. Check your connection, then reload the page.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button className="btn" onClick={() => location.reload()}>Reload</button>
            <a className="btn btn-soft" href="/">Go home</a>
          </div>
        </div>
      </div>
    );
  }
}
