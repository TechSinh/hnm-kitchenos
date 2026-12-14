import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, componentStack: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
    this.setState({ componentStack: errorInfo?.componentStack || '' });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, componentStack: '' });
  };

  render() {
    if (this.state.hasError) {
      // 🆕 Nếu có prop fallback → hiển thị fallback nhỏ thay vì trang đỏ to
      if (this.props.fallback !== undefined) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback({ error: this.state.error, reset: this.handleReset })
          : this.props.fallback;
      }

      // Trang lỗi to mặc định (giữ nguyên cho route content)
      const { error, componentStack } = this.state;
      const errorMessage = error?.message || String(error);
      const errorStack = error?.stack || '';
      const errorStr = error
        ? JSON.stringify(error, Object.getOwnPropertyNames(error), 2) || errorMessage
        : 'Lỗi không xác định';

      return (
        <div className="p-6 md:p-8 bg-red-50 border border-red-200 rounded-2xl m-4 md:m-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="text-3xl">⚠️</span>
            <div className="flex-1">
              <h1 className="text-lg md:text-xl font-bold text-red-700">
                Đã xảy ra lỗi giao diện
              </h1>
              <p className="text-sm text-red-600 mt-1">
                Tab này bị lỗi — các tab khác vẫn hoạt động bình thường.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-bold uppercase text-red-700 mb-1">Thông điệp</p>
              <pre className="bg-white p-3 rounded border border-red-100 text-xs text-red-600 overflow-auto max-h-32 whitespace-pre-wrap">
                {errorMessage}
              </pre>
            </div>

            {(errorStr || errorStack || componentStack) && (
              <details className="bg-white rounded border border-red-100">
                <summary className="cursor-pointer p-3 text-xs font-bold text-red-700">
                  Xem chi tiết kỹ thuật
                </summary>
                <pre className="p-3 text-xs text-slate-600 overflow-auto max-h-64 whitespace-pre-wrap border-t border-red-100">
                  {errorStack || errorStr}
                  {componentStack && `\n\n--- Component Stack ---${componentStack}`}
                </pre>
              </details>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={this.handleReset}
              className="max-md:min-h-11 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold text-sm"
            >
              Thử lại
            </button>
            <button
              onClick={() => window.location.reload()}
              className="max-md:min-h-11 bg-white hover:bg-slate-50 border border-red-300 text-red-700 px-4 py-2 rounded-lg font-bold text-sm"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}