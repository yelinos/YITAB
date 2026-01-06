import { memo, useEffect, useMemo, useState } from 'react';
import { MdAccessTime, MdCalendarToday } from 'react-icons/md';

const formatTime = (date) => {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
};

const formatDate = (date) => {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
};

const TimeWidget = memo(function TimeWidget() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeText = useMemo(() => formatTime(now), [now]);
  const dateText = useMemo(() => formatDate(now), [now]);

  return (
    <div className="widget widget-time">
      <div className="widget-header">
        <MdAccessTime />
        <span>时间</span>
      </div>
      <div className="widget-time-main">{timeText}</div>
      <div className="widget-sub">
        <MdCalendarToday />
        <span>{dateText}</span>
      </div>
    </div>
  );
});

TimeWidget.displayName = 'TimeWidget';

export { TimeWidget as default, TimeWidget };

