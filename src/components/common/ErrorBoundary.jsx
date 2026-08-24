import React from 'react';
import { Button, Result } from 'antd';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught UI Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
          <Result
            status="error"
            title="Something went wrong rendering this page."
            subTitle={this.state.error?.message || "An unexpected error occurred."}
            extra={[
              <Button type="primary" key="reload" onClick={() => window.location.reload()}>
                Reload Page
              </Button>,
              <Button key="dashboard" onClick={() => window.location.href = '/Dashboard'}>
                Go to Dashboard
              </Button>
            ]}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
