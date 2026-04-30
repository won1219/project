/* global React, Icon, dateUtils, appData */
const { useState, useEffect } = React;
const { fmtKorFull } = window.dateUtils;
const { STYLES } = window.appData;

// ──────────────────────────────────────────────────────────
// Diary Detail (modal)
// ──────────────────────────────────────────────────────────
function DiaryDetail({ date, diary, onClose, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(diary ? diary.text : "");
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    setEditing(false);
    setDraft(diary ? diary.text : "");
    setConfirmDel(false);
  }, [date, diary]);

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-back fade-in" onClick={onClose}>
      <div className="modal modal--detail pop-in" onClick={(e) => e.stopPropagation()}>
        <header className="modal__head">
          <div className="modal__title">
            <Icon name="book" size={16} />
            <span>{fmtKorFull(date)}</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="닫기">
            <Icon name="x" size={16} />
          </button>
        </header>

        {!diary && (
          <div className="modal__empty">
            <div className="modal__empty-art">
              <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
                <rect x="14" y="20" width="68" height="60" rx="6" fill="#fbecb0" stroke="#e1b73f" strokeWidth="1.5" />
                <line x1="26" y1="36" x2="70" y2="36" stroke="#e1b73f" strokeWidth="1.2" strokeDasharray="3 4" />
                <line x1="26" y1="48" x2="62" y2="48" stroke="#e1b73f" strokeWidth="1.2" strokeDasharray="3 4" />
                <line x1="26" y1="60" x2="58" y2="60" stroke="#e1b73f" strokeWidth="1.2" strokeDasharray="3 4" />
              </svg>
            </div>
            <p>이 날짜에는 아직 일기가 없어요.</p>
            <p className="modal__empty-hint">채팅으로 그날 일을 들려주시면 정리해드릴게요.</p>
          </div>
        )}

        {diary && !editing && (
          <>
            <div className="modal__meta">
              <span className="chip">{STYLES[diary.style].label}</span>
            </div>
            <div className="diary-body">
              {diary.text.split("\n").map((line, i) => <p key={i}>{line || "\u00A0"}</p>)}
            </div>
            <footer className="modal__foot">
              <button className="btn btn--danger-ghost" onClick={() => setConfirmDel(true)}>
                <Icon name="trash" size={14} /> 삭제
              </button>
              <button className="btn btn--primary" onClick={() => setEditing(true)}>
                <Icon name="pencil" size={14} /> 편집
              </button>
            </footer>
          </>
        )}

        {diary && editing && (
          <>
            <div className="modal__meta">
              <span className="chip chip--editing">편집 모드</span>
            </div>
            <textarea
              className="diary-edit"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              autoFocus
              rows={8}
            />
            <footer className="modal__foot">
              <button className="btn btn--ghost" onClick={() => { setEditing(false); setDraft(diary.text); }}>
                취소
              </button>
              <button className="btn btn--primary" onClick={() => { onSave(draft); setEditing(false); }}>
                <Icon name="check" size={14} /> 저장
              </button>
            </footer>
          </>
        )}

        {confirmDel && (
          <div className="confirm-back" onClick={() => setConfirmDel(false)}>
            <div className="confirm pop-in" onClick={(e) => e.stopPropagation()}>
              <div className="confirm__title">정말 삭제할까요?</div>
              <div className="confirm__body">이 일기는 되돌릴 수 없어요.</div>
              <div className="confirm__actions">
                <button className="btn btn--ghost" onClick={() => setConfirmDel(false)}>취소</button>
                <button className="btn btn--danger" onClick={() => { onDelete(); setConfirmDel(false); }}>삭제</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Settings modal
// ──────────────────────────────────────────────────────────
function Settings({ style, onChange, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-back fade-in" onClick={onClose}>
      <div className="modal modal--settings pop-in" onClick={(e) => e.stopPropagation()}>
        <header className="modal__head">
          <div className="modal__title">
            <Icon name="settings" size={16} />
            <span>설정</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="닫기"><Icon name="x" size={16} /></button>
        </header>

        <div className="settings__section-title">일기 스타일</div>
        <div className="settings__hint">새로 작성하는 일기에만 적용됩니다.</div>

        <div className="style-list">
          {Object.entries(STYLES).map(([k, v]) => (
            <label key={k} className={"style-card" + (style === k ? " is-on" : "")}>
              <input type="radio" name="style" checked={style === k} onChange={() => onChange(k)} />
              <div className="style-card__radio">
                {style === k && <span />}
              </div>
              <div className="style-card__body">
                <div className="style-card__name">
                  {v.label}
                  {v.default && <span className="style-card__tag">기본</span>}
                </div>
                <div className="style-card__desc">{v.desc}</div>
              </div>
              <StylePreviewMini kind={k} />
            </label>
          ))}
        </div>

        <footer className="modal__foot modal__foot--single">
          <button className="btn btn--primary" onClick={onClose}>완료</button>
        </footer>
      </div>
    </div>
  );
}

function StylePreviewMini({ kind }) {
  const lines = {
    conversational: ["일기장아,", "오늘은…"],
    narrative: ["오늘은 ___", "___했다."],
    list: ["- 회의", "- 저녁 약속"],
    emotion: ["떨렸지만", "후련했다 ♡"],
    gratitude: ["1. ___", "2. ___"],
  }[kind] || [];
  return (
    <div className="style-mini">
      {lines.map((l, i) => <div key={i} className="style-mini__line">{l}</div>)}
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Mobile drawer
// ──────────────────────────────────────────────────────────
function MobileDrawer({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="drawer-back fade-in" onClick={onClose}>
      <div className="drawer pop-in" onClick={(e) => e.stopPropagation()}>
        <div className="drawer__handle" />
        {children}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Confirm dialog (generic)
// ──────────────────────────────────────────────────────────
function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel, danger }) {
  return (
    <div className="modal-back fade-in" onClick={onCancel}>
      <div className="confirm confirm--standalone pop-in" onClick={(e) => e.stopPropagation()}>
        <div className="confirm__title">{title}</div>
        <div className="confirm__body">{body}</div>
        <div className="confirm__actions">
          <button className="btn btn--ghost" onClick={onCancel}>취소</button>
          <button className={"btn " + (danger ? "btn--danger" : "btn--primary")} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

window.DiaryDetail = DiaryDetail;
window.Settings = Settings;
window.MobileDrawer = MobileDrawer;
window.ConfirmDialog = ConfirmDialog;
