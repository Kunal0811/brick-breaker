export default class SettingsLayoutManager {
  static calculate(width, height, rows) {
    const landscape = width >= 560 && width > height * 1.2;

    const compact = height < 580;

    const ultraCompact = height < 380;

    const columns = landscape ? 2 : 1;

    const margin = ultraCompact ? 6 : 12;

    const panelWidth = Math.min(width - margin * 2, landscape ? 850 : 480);

    const gap = ultraCompact ? 4 : compact ? 6 : 12;

    const padding = ultraCompact ? 5 : compact ? 8 : 14;

    const headerHeight = ultraCompact ? 36 : compact ? 48 : 80;

    const buttonHeight = ultraCompact ? 32 : compact ? 36 : 48;

    const footerHeight = ultraCompact ? 18 : compact ? 24 : 36;

    const titleHeight = ultraCompact ? 19 : compact ? 22 : 32;

    const rowCount = Math.ceil(rows.length / columns);

    const rowWidth = (panelWidth - padding * 2 - gap * (columns - 1)) / columns;

    const rowHeights = [];

    for (let index = 0; index < rowCount; index++) {
      const group = rows.slice(index * columns, index * columns + columns);

      const hasSlider = group.some((row) => Boolean(row.slider));

      rowHeights.push(hasSlider ? (compact ? 106 : 142) : compact ? 44 : 72);
    }

    const panelHeight =
      rowHeights.reduce((total, value) => total + value, 0) +
      gap * Math.max(0, rowCount - 1) +
      padding * 2;

    const contentHeight =
      headerHeight + panelHeight + gap + buttonHeight + footerHeight;

    const availableHeight = Math.max(1, height - margin * 2);

    const scale = Math.min(1, availableHeight / contentHeight);

    const startY = Math.max(margin, (height - contentHeight * scale) / 2);

    return {
      width,
      height,
      landscape,
      compact,
      ultraCompact,
      columns,
      margin,
      panelWidth,
      panelHeight,
      gap,
      padding,
      headerHeight,
      buttonHeight,
      footerHeight,
      titleHeight,
      rowCount,
      rowWidth,
      rowHeights,
      contentHeight,
      availableHeight,
      scale,
      startY,
      requiresCompactLayout: scale < 1,
    };
  }
}
