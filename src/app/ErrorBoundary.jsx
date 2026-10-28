import { Button } from 'components/Elements/Button';
/**
 * @module ErrorBoundary - 全局错误边界组件
 *
 * @description 捕获子组件渲染异常,在失败时显示降级界面。
 *
 * @responsibilities
 * - 捕获渲染过程中的错误
 * - 避免整个页面白屏
 * - 提供基本的恢复提示
 *
 * @input
 * - React 子组件树
 *
 * @output
 * - 正常 UI 或错误提示 UI
 *
 * @dependencies
 * - React.PureComponent
 */
import { PureComponent } from 'react';
import { logger } from 'utils/logger';

/**
 * 错误边界组件,用于包裹主界面。
 */
class ErrorBoundary extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      error: false,
    };
  }

  /**
   * 捕获渲染错误,更新状态。
   * @param {Error} error - 捕获到的错误对象
   * @param {object} errorInfo - React 提供的错误信息
   */
  componentDidCatch(error, errorInfo) {
    this.setState({ error: true });
    logger.error('Uncaught render error', error, errorInfo);
  }

  /**
   * 根据错误状态渲染降级 UI 或正常内容。
   * @returns {React.ReactNode} 渲染结果
   */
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
              <Button variant="primary" onClick={() => window.location.reload()}>Reload</Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
