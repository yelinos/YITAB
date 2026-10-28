const number = (value) => Number.parseFloat(value) || 0;
const FONT_PROPERTIES = ['font', 'letterSpacing', 'wordSpacing', 'wordBreak', 'textTransform', 'textIndent', 'tabSize'];

export const createTextareaMirrors = () => {
  const create = () => {
    const mirror = document.createElement('div');
    Object.assign(mirror.style, {
      position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap',
      top: '0', left: '-9999px', padding: '0', boxSizing: 'content-box',
      overflowWrap: 'break-word', contain: 'layout style paint', pointerEvents: 'none',
    });
    document.body.appendChild(mirror);
    return mirror;
  };
  return { collapsed: create(), expanded: create() };
};

// 在尺寸、位置、字体或预设变化时读取几何信息；普通输入复用这份快照。
export const readTextareaMetrics = ({ textarea, form, stack, scale, collapsedInsets }) => {
  const textStyle = getComputedStyle(textarea);
  const formStyle = getComputedStyle(form);
  const stackStyle = getComputedStyle(stack);
  const lineHeight = (number(textStyle.fontSize) || 16) * 1.5;
  const framePadding = number(formStyle.getPropertyValue('--search-multiline-padding'));
  const editorPadding = number(formStyle.getPropertyValue('--search-multiline-text-padding'));
  const footerHeight = number(formStyle.getPropertyValue('--search-multiline-action-height'));
  const footerGap = number(formStyle.getPropertyValue('--search-multiline-gap'));
  const borderHeight = number(formStyle.borderTopWidth) + number(formStyle.borderBottomWidth);
  const formWidth = form.clientWidth;
  const insets = form.classList.contains('searchBarExpanded') ? collapsedInsets
    : formWidth - textarea.clientWidth + number(textStyle.paddingLeft) + number(textStyle.paddingRight);
  const toggle = stack.querySelector('.searchTypeToggle');
  const toggleHeight = toggle?.getBoundingClientRect().height || 0;
  const toggleMargin = toggle ? number(getComputedStyle(toggle).marginBottom) * scale : 0;
  const stackGap = number(stackStyle.rowGap) * scale;
  const baseTop = stack.getBoundingClientRect().top - number(stackStyle.marginTop) * scale
    + toggleHeight + toggleMargin + stackGap;

  return {
    insets, lineHeight, scale, baseTop,
    collapsedWidth: Math.max(1, formWidth - insets),
    expandedWidth: Math.max(1, formWidth - (framePadding + editorPadding) * 2),
    extraHeight: editorPadding * 2 + framePadding * 2 + footerHeight + footerGap + borderHeight,
    topReserve: Math.max(100, toggleHeight + toggleMargin + stackGap + 20),
    bottomReserve: 20 + number(stackStyle.paddingBottom) * scale,
    font: Object.fromEntries(FONT_PROPERTIES.map((property) => [property, textStyle[property]])),
  };
};

export const configureTextareaMirrors = (mirrors, metrics) => {
  for (const name of ['collapsed', 'expanded']) {
    Object.assign(mirrors[name].style, metrics.font, {
      lineHeight: `${metrics.lineHeight}px`, width: `${metrics[`${name}Width`]}px`,
    });
  }
};

export const measureTextareaContent = (mirrors, metrics, value) => {
  const text = `${value}\u200b`;
  // 两个宽度的镜像先写完，再读高度，避免写宽度与读布局交错。
  mirrors.collapsed.textContent = text;
  mirrors.expanded.textContent = text;
  const multiline = value.includes('\n') || mirrors.collapsed.scrollHeight > metrics.lineHeight * 1.1;
  return { multiline, height: multiline ? mirrors.expanded.scrollHeight + metrics.extraHeight : 0 };
};
