import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="mx-auto flex min-h-64 max-w-6xl flex-1 flex-col items-center justify-center gap-4 px-4 text-center"><h1 className="text-2xl font-bold text-ink">Une erreur est survenue.</h1><button type="button" className="rounded-lg bg-brand px-5 py-3 font-semibold text-ink" onClick={() => window.location.reload()}>Recharger la page</button></main>;
  }
}
