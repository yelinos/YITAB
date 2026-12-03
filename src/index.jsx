/**
 * @module EntryBootstrap - 新标签页入口渲染模块
 *
 * @description 负责页面启动时的基础初始化,设置语言并挂载 React 根组件。
 *
 * @responsibilities
 * - 设置 HTML lang 属性,让浏览器与无障碍工具识别当前语言
 * - 在渲染前应用主题、预设样式与缩放等启动设置
 * - 使用错误边界保护主界面渲染
 *
 * @input
 * - variables.languagecode: 当前语言代码
 * - applyBootSettings(): 启动设置函数
 *
 * @output
 * - 渲染后的 React 根组件树
 *
 * @dependencies
 * - ./app/App
 * - ./app/ErrorBoundary
 * - ./utils/settings
 */
import { createRoot } from 'react-dom/client';

import App from './app/App';
import ErrorBoundary from './app/ErrorBoundary';
import variables from './config/variables';
import ToastHost from './features/settings/ToastHost';
import { applyBootSettings } from './utils/settings';

import 'react-toastify/dist/ReactToastify.css';
import './scss/index.scss';

// 设置页面语言,影响浏览器无障碍朗读与字体选择。
document.documentElement.lang = variables.languagecode.replace('_', '-');

// 在渲染前应用主题、缩放等启动设置,避免闪烁。
applyBootSettings();

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
      <ToastHost />
      <App />
    </ErrorBoundary>,
  );
}
