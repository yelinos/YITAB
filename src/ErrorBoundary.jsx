import { PureComponent } from 'react';

class ErrorBoundary extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      error: false,
    };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error: true });
    console.error('Error boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="criticalError">
          <div className="criticalError-message">
            <h1>A critical error has occurred</h1>
            <p>
              The new tab page could not be loaded. Please uninstall the extension and try again.
            </p>
            <div className="criticalError-actions">
              <button onClick={() => window.location.reload()}>Reload</button>
              <a href="https://discord.gg/zv8C9F8" target="_blank" rel="noreferrer">
                Support Discord
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
