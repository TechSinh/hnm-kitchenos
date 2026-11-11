import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // Dùng JSON.stringify để không bao giờ bị crash khi in object
      const errorStr = JSON.stringify(this.state.error, Object.getOwnPropertyNames(this.state.error), 2) || String(this.state.error);
      
      return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-2xl m-6">
          <h1 className="text-xl font-bold text-red-700 mb-2">Đã xảy ra lỗi giao diện!</h1>
          <pre className="bg-white p-4 rounded border border-red-100 text-xs text-red-500 overflow-auto max-h-64 whitespace-pre-wrap">
            {errorStr}
          </pre>
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold"
          >
            Thử tải lại trang này
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}