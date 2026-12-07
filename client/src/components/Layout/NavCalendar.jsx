import { useEffect, useRef, useState } from 'react';
import { FiCalendar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Today's date, refreshed every minute so it rolls over at midnight without a reload
const useToday = () => {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setToday((prev) => (sameDay(prev, now) ? prev : now));
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return today;
};

/** Header date chip; click it to open a month calendar. */
const NavCalendar = () => {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const ref = useRef(null);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    // Always open on the current month
    if (!open) setView(new Date(today.getFullYear(), today.getMonth(), 1));
    setOpen((o) => !o);
  };

  const shiftMonth = (delta) => setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const label = today.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  const monthLabel = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  return (
    <div className="relative hidden sm:block" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
          open ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
        }`}
      >
        <FiCalendar size={14} className={open ? 'text-indigo-600' : 'text-slate-400'} />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Calendar"
          className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/60 z-50 animate-fade-in"
        >
          {/* Month navigation */}
          <div className="flex items-center justify-between mb-3">
            <button type="button" onClick={() => shiftMonth(-1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Previous month">
              <FiChevronLeft size={16} />
            </button>
            <span className="text-sm font-bold text-slate-800">{monthLabel}</span>
            <button type="button" onClick={() => shiftMonth(1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Next month">
              <FiChevronRight size={16} />
            </button>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((d) => (
              <span key={d} className="text-center text-[10px] font-bold uppercase text-slate-400 py-1">{d}</span>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((date, i) =>
              date ? (
                <span
                  key={i}
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold ${
                    sameDay(date, today)
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : date.getDay() === 0
                      ? 'text-rose-500'
                      : 'text-slate-700'
                  }`}
                  aria-current={sameDay(date, today) ? 'date' : undefined}
                >
                  {date.getDate()}
                </span>
              ) : (
                <span key={i} />
              )
            )}
          </div>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => setView(new Date(today.getFullYear(), today.getMonth(), 1))}
              className="mt-3 w-full py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
            >
              Back to today
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default NavCalendar;
