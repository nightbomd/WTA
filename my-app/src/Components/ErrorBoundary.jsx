import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Keep the app from disappearing silently while retaining useful diagnostics.
    console.error(`Error rendering ${this.props.name || "this section"}:`, error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main
        role="alert"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          background: "var(--bg-color, #101010)",
          color: "#f5f5f5",
          textAlign: "center",
        }}
      >
        <div>
          <h1>Something went wrong</h1>
          <p style={{ color: "#a6a6a6" }}>
            {this.props.message || "This section could not be displayed."}
          </p>
          <button type="button" onClick={this.handleRetry}>
            Try again
          </button>
        </div>
      </main>
    );
  }
}
