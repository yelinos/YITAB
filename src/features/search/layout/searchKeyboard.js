export const getSearchEnterAction = ({ key, shiftKey, isComposing, keyCode }, multilineEnabled) => {
  // Enter 也用于确认输入法候选词；部分浏览器仅通过 229 标记输入法事件。
  if (key !== 'Enter' || isComposing || keyCode === 229) return 'none';
  if (shiftKey) return multilineEnabled ? 'newline' : 'prevent';
  return 'search';
};
