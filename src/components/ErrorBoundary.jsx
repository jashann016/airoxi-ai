import React from 'react';

/**
 * Production Error Boundary preventing uncaught UI exceptions from crashing the app.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="card" style={{ margin: '2rem auto', maxWidth: '600px' }}>
          <h2>Something went wrong</h2>
          <p className="muted">{this.state.errorMessage}</p>
          <button type="button" className="btn btn-primary" onClick={this.handleReset}>
            Recover Interface
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
