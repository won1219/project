/* global React, Icon, dateUtils, appData, aiUtils */
const { useState, useEffect, useRef, useMemo } = React;
const { TODAY, fmtKey, fmtKor, fmtKorFull, addDays } = window.dateUtils;
const { STYLES } = window.appData;

// ──────────────────────────────────────────────────────────
// Calendar
// ──────────────────────────────────────────────────────────
function Calendar({ diaries, selectedKey, onSelect, compact }) {
  const [view, setView] = useState(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ day: prevDays - startWeekday + 1 + i, mute: true, date: new Date(year, month - 1, prevDays - startWeekday + 1 + i) });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, date: new Date(year, month, d) });
  }
  while (cells.length % 7 !== 0) {
    const offset = cells.length - (startWeekday + daysInMonth) + 1;
    cells.push({ day: offset, mute: true, date: new Date(year, month + 1, offset) });
  }

  return (
    <div className="cal">
      <div className="cal__head">
        <button className="cal__nav" onClick={() => setView(new Date(year, month - 1, 1))} aria-label="이전 달">
          <Icon name="chevron-left" size={16} />
        </button>
        <div className="cal__title">
          <span className="cal__year">{year}</span>
          <span className="cal__month">{month + 1}월</span>
        </div>
        <button className="cal__nav" onClick={() => setView(new Date(year, month + 1, 1))} aria-label="다음 달">
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
      <div className="cal__dows">
        {["일", "월", "화", "수", "목", "금", "토"].map((d, i) => (
          <div key={d} className={"cal__dow" + (i === 0 ? " cal__dow--sun" : "")}>{d}</div>
        ))}
      </div>
      <div className="cal__grid">
        {cells.map((c, i) => {
          const k = fmtKey(c.date);
          const has = !!diaries[k];
          const isToday = fmtKey(c.date) === fmtKey(TODAY);
          const isSel = selectedKey === k;
          const cls = ["cal__cell"];
          if (c.mute) cls.push("is-mute");
          if (has) cls.push("has-diary");
          if (isToday) cls.push("is-today");
          if (isSel) cls.push("is-sel");
          return (
            <button key={i} className={cls.join(" ")} onClick={() => !c.mute && onSelect(c.date)}>
              <span className="cal__day">{c.day}</span>
              {has && <span className="cal__dot" />}
            </button>
          );
        })}
      </div>
      <div className="cal__legend">
        <span className="cal__legend-dot" /> <span>일기 있음</span>
        <span className="cal__legend-spacer" />
        <span>{Object.keys(diaries).length}일 작성</span>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Chat bubble + preview card
// ──────────────────────────────────────────────────────────
function MessageList({ messages, onSave, onRegenerate, savedKeys }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages.length]);

  return (
    <div className="msgs" ref={ref}>
      {messages.map((m, i) => {
        if (m.role === "ai" && m.kind === "welcome") return <WelcomeBubble key={m.id} m={m} />;
        if (m.role === "ai" && m.kind === "preview") return (
          <PreviewBubble
            key={m.id}
            m={m}
            saved={savedKeys.has(m.id)}
            onSave={() => onSave(m)}
            onRegen={() => onRegenerate(m)}
          />
        );
        if (m.role === "ai" && m.kind === "info") return <InfoBubble key={m.id} m={m} />;
        if (m.role === "ai" && m.kind === "thinking") return <ThinkingBubble key={m.id} />;
        if (m.role === "ai" && m.kind === "error") return <ErrorBubble key={m.id} m={m} />;
        if (m.role === "user") return <UserBubble key={m.id} m={m} />;
        return null;
      })}
    </div>
  );
}

function Avatar() {
  return (
    <div className="avatar">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M9.94 13.06 8 18l-1.94-4.94L1 11l5.06-2.06L8 4l1.94 4.94L15 11Z" fill="#2b2a22" />
        <path d="M18 3v4M16 5h4M19 16v3M17.5 17.5h3" stroke="#2b2a22" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function WelcomeBubble({ m }) {
  return (
    <div className="msg msg--ai fade-up">
      <Avatar />
      <div className="bubble bubble--welcome">
        <div className="bubble__title">{m.text}</div>
        {m.hint && <div className="bubble__hint">{m.hint}</div>}
      </div>
    </div>
  );
}

function UserBubble({ m }) {
  return (
    <div className="msg msg--user fade-up">
      <div className="bubble bubble--user">{m.text}</div>
    </div>
  );
}

function InfoBubble({ m }) {
  return (
    <div className="msg msg--ai fade-up">
      <Avatar />
      <div className="bubble bubble--info">{m.text}</div>
    </div>
  );
}

function ErrorBubble({ m }) {
  return (
    <div className="msg msg--ai fade-up">
      <Avatar />
      <div className="bubble bubble--error">
        <div className="bubble__title">{m.text}</div>
        <div className="bubble__hint">잠시 후 다시 시도해주세요.</div>
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="msg msg--ai fade-up">
      <Avatar />
      <div className="bubble bubble--thinking">
        <span className="dots"><i /><i /><i /></span>
        <span>일기로 정리 중…</span>
      </div>
    </div>
  );
}

function PreviewBubble({ m, saved, onSave, onRegen }) {
  return (
    <div className="msg msg--ai fade-up">
      <Avatar />
      <div className="preview">
        <div className="preview__meta">
          <span className="preview__date">{fmtKor(m.date)} 일기</span>
          <span className="preview__style">{STYLES[m.style].label}</span>
        </div>
        <div className={"preview__card" + (saved ? " is-saved" : "")}>
          <div className="preview__paper-edge" />
          <div className="preview__text">{m.text}</div>
        </div>
        {!saved ? (
          <div className="preview__actions">
            <button className="btn btn--primary" onClick={onSave}>
              <Icon name="check" size={14} /> 저장하기
            </button>
            <button className="btn btn--ghost" onClick={onRegen}>
              <Icon name="rotate" size={14} /> 다시 써줘
            </button>
          </div>
        ) : (
          <div className="preview__saved-tag">
            <Icon name="check" size={13} /> 저장됨 · 달력에서 확인하세요
          </div>
        )}
      </div>
    </div>
  );
}

window.Calendar = Calendar;
window.MessageList = MessageList;
