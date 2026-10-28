// 只兼容由 token 预设生成的旧搜索框规则，保留用户直接编写的 CSS。
export const upgradePresetSearchCss = (css, activePresetId, presets) => {
  if (typeof css !== 'string' || !Array.isArray(presets)) return css;
  const activePreset = presets.find((preset) => preset?.id === activePresetId);
  if (!activePreset?.tokens || !css.includes('--preset-accent:')) return css;

  return css.replace(
    /\.searchBar input\[type=(['"])text\1\]\s*\{([^{}]*)\}/g,
    (rule, _quote, declarations) => {
      const color = declarations.match(/(?:^|\n)\s*color:\s*([^;\n]+);/);
      if (!color) return rule;
      const frameDeclarations = declarations.replace(color[0], '');
      return `#center .searchBar {${frameDeclarations}}\n#center .searchBar textarea.searchTextarea {\n  color: ${color[1]};\n}`;
    },
  ).replace(
    /\.searchBar input\[type=(['"])text\1\]::placeholder/g,
    '#center .searchBar textarea.searchTextarea::placeholder',
  );
};
