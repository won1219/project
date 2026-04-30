/* global React, ReactDOM, Icon, Calendar, MessageList, DiaryDetail, Settings, MobileDrawer, ConfirmDialog, dateUtils, appData, aiUtils */
const { useState, useEffect, useRef } = React;
const { TODAY, fmtKey, fmtKor, fmtKorFull, addDays } = window.dateUtils;
const { SEED_DIARIES, SEED_CHAT, STYLES } = window.appData;
const { mockAI } = window.aiUtils;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "lime",
  "density": "comfy",
  "showHints": true
}/*EDITMODE-END*/;

let __mid = 1000;
const mid = () => "m" + (++__mid);

function App() {
  const [diaries, setDiaries] = useState(SEED_DIARIES);
  const [messages, setMessages] = useState(SEED_CHAT.map((m, i) => ({ ...m, id: "seed-" + i })));
  const [savedKeys, setSavedKeys] = useState(new Set());
  const [draft, setDraft] = useState("");
  const [style, setStyle] = useState("narrative");
  const [selDate, setSelDate] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showMobileCal, setShowMobileCal] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [thinking, setThinking] = useState(false);

  const inputRef = useRef(null);

  // Tweaks
  const [tweaks, setTweaksState] = useState(TWEAK_DEFAULTS);
  const setTweak = (patch) => {
    setTweaksState((cur) => ({ ...cur, ...patch }));
    window.parent.postMessage({ type: "__edit_mode_set_keys", edits: patch }, "*");
  };
  const [tweakOpen, setTweakOpen] = useState(false);
  useEffect(() => {
    const handler = (e) => {
      if (!e.data) return;
      if (e.data.type === "__activate_edit_mode") setTweakOpen(true);
      if (e.data.type === "__deactivate_edit_mode") setTweakOpen(false);
    };
    window.addEventListener("message", handler);
    window.parent.postMessage({ type: "__edit_mode_available" }, "*");
    return () => window.removeEventListener("message", handler);
  }, []);

  // Apply accent tweak
  useEffect(() => {
    const root = document.documentElement;
    const accents = {
      lime: { primary: "#c8e26a", deep: "#a9c84a", soft: "#e6f0c0" },
      yellow: { primary: "#f4d35e", deep: "#e1b73f", soft: "#fbecb0" },
      sage: { primary: "#b0cf9f", deep: "#8aaf78", soft: "#dde8d3" },
      mint: { primary: "#a7e3c8", deep: "#7bc3a6", soft: "#d6efe1" },
    };
    const a = accents[tweaks.accent] || accents.lime;
    root.style.setProperty("--lime", a.primary);
    root.style.setProperty("--lime-deep", a.deep);
    root.style.setProperty("--lime-soft", a.soft);
  }, [tweaks.accent]);

  useEffect(() => {
    document.body.dataset.density = tweaks.density;
  }, [tweaks.density]);

  // Send a message
  const send = () => {
    const text = draft.trim();
    if (!text || thinking) return;
    setDraft("");
    setMessages((cur) => [...cur, { id: mid(), role: "user", text }]);
    setThinking(true);

    setTimeout(() => {
      const result = mockAI(text, style, TODAY, diaries);
      setThinking(false);
      if (result.reject === "smalltalk") {
        setMessages((cur) => [...cur, { id: mid(), role: "ai", kind: "info", text: result.message }]);
        return;
      }
      if (result.reject === "future") {
        setMessages((cur) => [...cur, { id: mid(), role: "ai", kind: "info", text: result.message }]);
        return;
      }
      const newMsgs = result.cards.map((c) => ({
        id: mid(),
        role: "ai",
        kind: "preview",
        date: c.date,
        style: c.style,
        text: c.text,
        sourceText: text,
      }));
      setMessages((cur) => [...cur, ...newMsgs]);
    }, 700);
  };

  const handleSave = (m) => {
    const k = fmtKey(m.date);
    setDiaries((cur) => ({ ...cur, [k]: { text: m.text, style: m.style } }));
    setSavedKeys((cur) => { const n = new Set(cur); n.add(m.id); return n; });
  };

  const handleRegen = (m) => {
    setMessages((cur) => cur.map((x) => x.id === m.id ? { ...x, text: regen(x.text, m.style) } : x));
  };

  const regen = (prev, st) => {
    // tiny variation
    const variants = {
      narrative: ["문득 그런 하루였구나 싶었다.", "돌아보니 마음에 잔잔하게 남는 하루였다.", "조금은 벅차고, 조금은 따뜻한 날이었다."],
      conversational: ["참 신기하지, 이런 하루도 있더라.", "오늘은 너한테 다 털어놓고 싶었어.", "별일 아닌 것 같지만 적어두고 싶었어."],
      list: ["- 그리고 한 가지 더 떠올랐다", "- 오늘 가장 좋았던 순간"],
      emotion: ["감정의 결이 평소보다 또렷한 하루였다.", "마음이 천천히 가라앉는 저녁이었다."],
      gratitude: ["+ 새로 추가된 감사한 일", "+ 지나고 보니 더 고마운 일"],
    }[st] || [""];
    const pick = variants[Math.floor(Math.random() * variants.length)];
    return prev.replace(/\.$/, "") + " " + pick;
  };

  const handleDelete = (date) => {
    const k = fmtKey(date);
    setDiaries((cur) => { const n = { ...cur }; delete n[k]; return n; });
    setSelDate(null);
  };

  const handleEditSave = (date, text) => {
    const k = fmtKey(date);
    setDiaries((cur) => ({ ...cur, [k]: { ...cur[k], text } }));
  };

  const resetChat = () => {
    setMessages([{ id: "seed-0", role: "ai", kind: "welcome", text: SEED_CHAT[0].text, hint: SEED_CHAT[0].hint }]);
    setSavedKeys(new Set());
    setConfirmReset(false);
  };

  const onDateSelect = (date) => {
    setSelDate(date);
    setShowMobileCal(false);
  };

  const totalDays = Object.keys(diaries).length;
  const streak = computeStreak(diaries);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand__mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M4 5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v15.5a.5.5 0 0 1-.8.4L17 19l-2.2 1.9a.5.5 0 0 1-.6 0L12 19l-2.2 1.9a.5.5 0 0 1-.6 0L7 19l-2.2 1.9A.5.5 0 0 1 4 20.5V5Z" fill="var(--lime)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M8 8h7M8 11h5" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="brand__name">
            <span className="brand__title">chat diary</span>
            <span className="brand__sub">말하면 일기가 되는 곳</span>
          </div>
        </div>
        <div className="topbar__actions">
          <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(true)}>
            <Icon name="rotate" size={13} /> 대화 초기화
          </button>
          <button className="icon-btn icon-btn--lg" onClick={() => setShowSettings(true)} aria-label="설정">
            <Icon name="settings" size={18} />
          </button>
        </div>
      </header>

      <main className="layout">
        <aside className="side">
          <div className="side__stats">
            <div className="stat">
              <div className="stat__num">{totalDays}<span>일</span></div>
              <div className="stat__lbl">기록한 날</div>
            </div>
            <div className="stat stat--accent">
              <div className="stat__num">{streak}<span>일</span></div>
              <div className="stat__lbl">연속 기록</div>
            </div>
          </div>
          <Calendar
            diaries={diaries}
            selectedKey={selDate ? fmtKey(selDate) : null}
            onSelect={onDateSelect}
          />
          <div className="side__style">
            <div className="side__style-row">
              <span className="side__style-lbl">현재 스타일</span>
              <button className="link-btn" onClick={() => setShowSettings(true)}>변경</button>
            </div>
            <div className="side__style-name">{STYLES[style].label}</div>
            <div className="side__style-desc">{STYLES[style].desc}</div>
          </div>
        </aside>

        <section className="chat">
          <div className="chat__head">
            <div>
              <div className="chat__date">{fmtKorFull(TODAY)}</div>
              <div className="chat__hint">오늘 있었던 일을 들려주세요</div>
            </div>
            <div className="chat__chip">
              <span className="chat__chip-dot" />
              {STYLES[style].label}으로 정리 중
            </div>
          </div>

          <MessageList
            messages={thinking ? [...messages, { id: "thinking", role: "ai", kind: "thinking" }] : messages}
            onSave={handleSave}
            onRegenerate={handleRegen}
            savedKeys={savedKeys}
          />

          <div className="composer">
            <div className="composer__inner">
              <textarea
                ref={inputRef}
                className="composer__input"
                placeholder="오늘 있었던 일을 편하게 적어주세요…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
                }}
                rows={1}
              />
              <button
                className={"send-btn" + (draft.trim() ? " is-on" : "")}
                onClick={send}
                disabled={!draft.trim() || thinking}
                aria-label="전송"
              >
                <Icon name="send" size={16} />
              </button>
            </div>
            {tweaks.showHints && (
              <div className="composer__hints">
                <button className="hint" onClick={() => setDraft("어제 도서관에서 책을 읽었어")}>
                  어제 도서관에서…
                </button>
                <button className="hint" onClick={() => setDraft("오늘 회의에서 발표했어. 긴장됐지만 잘 마쳤고 저녁엔 치킨 먹음")}>
                  오늘 회의 발표…
                </button>
                <button className="hint" onClick={() => setDraft("내일 회의가 있을 거야 너무 기대돼")}>
                  내일 일이 기대돼…
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <button className="fab" onClick={() => setShowMobileCal(true)} aria-label="달력 보기">
        <Icon name="calendar" size={18} />
        <span>달력</span>
        <Icon name="chevron-up" size={14} />
      </button>

      {selDate && (
        <DiaryDetail
          date={selDate}
          diary={diaries[fmtKey(selDate)]}
          onClose={() => setSelDate(null)}
          onSave={(text) => handleEditSave(selDate, text)}
          onDelete={() => handleDelete(selDate)}
        />
      )}

      {showSettings && (
        <Settings style={style} onChange={setStyle} onClose={() => setShowSettings(false)} />
      )}

      {confirmReset && (
        <ConfirmDialog
          title="대화를 초기화할까요?"
          body="채팅 기록만 비워지고, 저장된 일기는 그대로 유지돼요."
          confirmLabel="초기화"
          onCancel={() => setConfirmReset(false)}
          onConfirm={resetChat}
          danger
        />
      )}

      <MobileDrawer open={showMobileCal} onClose={() => setShowMobileCal(false)}>
        <Calendar diaries={diaries} selectedKey={null} onSelect={onDateSelect} />
      </MobileDrawer>

      {tweakOpen && (
        <div className="tweaks">
          <div className="tweaks__head">
            <strong>Tweaks</strong>
            <button className="icon-btn" onClick={() => {
              setTweakOpen(false);
              window.parent.postMessage({ type: "__edit_mode_dismissed" }, "*");
            }}><Icon name="x" size={14} /></button>
          </div>
          <div className="tweaks__group">
            <div className="tweaks__lbl">액센트 컬러</div>
            <div className="tweaks__row">
              {[
                ["lime", "#c8e26a", "연두"],
                ["yellow", "#f4d35e", "옐로"],
                ["sage", "#b0cf9f", "세이지"],
                ["mint", "#a7e3c8", "민트"],
              ].map(([k, c, lbl]) => (
                <button key={k} className={"swatch" + (tweaks.accent === k ? " is-on" : "")}
                  onClick={() => setTweak({ accent: k })} title={lbl}>
                  <span style={{ background: c }} />
                  <em>{lbl}</em>
                </button>
              ))}
            </div>
          </div>
          <div className="tweaks__group">
            <div className="tweaks__lbl">밀도</div>
            <div className="seg">
              {["compact", "comfy", "spacious"].map((d) => (
                <button key={d} className={tweaks.density === d ? "is-on" : ""} onClick={() => setTweak({ density: d })}>
                  {d === "compact" ? "촘촘" : d === "comfy" ? "기본" : "여유"}
                </button>
              ))}
            </div>
          </div>
          <div className="tweaks__group">
            <label className="toggle">
              <input type="checkbox" checked={tweaks.showHints} onChange={(e) => setTweak({ showHints: e.target.checked })} />
              <span>입력 힌트 칩 표시</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

function computeStreak(diaries) {
  let n = 0;
  let cursor = new Date(TODAY);
  while (true) {
    if (diaries[fmtKey(cursor)]) {
      n++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return n;
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
