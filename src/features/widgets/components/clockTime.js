export const createClockFormatters = (locale) => {
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  const seconds = new Intl.DateTimeFormat(locale, { second: '2-digit' });
  const date = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'short' });
  const year = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'numeric', day: 'numeric' });
  let lunar;
  try {
    lunar = new Intl.DateTimeFormat(locale, { calendar: 'chinese', month: 'long', day: 'numeric' });
  } catch { /* 不支持农历的浏览器仍显示公历。 */ }
  let calendarKey;
  let calendarText;

  return {
    time: (now) => time.format(now),
    seconds: (now) => seconds.format(now),
    calendar: (now) => {
      const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      if (key !== calendarKey) {
        calendarKey = key;
        calendarText = { date: date.format(now), year: year.format(now), lunar: lunar?.format(now) || '' };
      }
      return calendarText;
    },
  };
};

// 对齐秒/分钟边界；后台页停止计时，回到前台时立即校准。
export const startVisibilityClock = ({
  document: page, interval, onTick, now = Date.now,
  setTimer = setTimeout, clearTimer = clearTimeout,
}) => {
  let timer = null;
  const stop = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };
  const update = () => {
    stop();
    if (page.visibilityState !== 'visible') return;
    const timestamp = now();
    onTick(new Date(timestamp));
    timer = setTimer(update, interval - timestamp % interval);
  };
  page.addEventListener('visibilitychange', update);
  update();
  return () => {
    stop();
    page.removeEventListener('visibilitychange', update);
  };
};
