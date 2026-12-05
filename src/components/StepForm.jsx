// 생년월일시를 한 화면에 하나씩 순서대로 묻는 입력 (성별 → 생년월일 → 태어난 시각 → 태어난 곳).
// 입력값은 저장하지 않고 onSubmit 으로만 넘긴다 (Start.jsx 가 sessionStorage 에 잠시 둠).
import { useEffect, useMemo, useRef, useState } from 'react';
import { CITIES, computeSaju, SajuInputError } from '../lib/saju.js';
import Select from './Select.jsx';
import { loadPresets, savePreset } from '../lib/storage.js';
import PresetSheet from './PresetSheet.jsx';
import { cleanName } from '../lib/callName.js';
import { iljooInfo } from '../lib/iljoo.js';

// 입력하는 동안 여덟 글자가 하나씩 채워지는 미리보기 (2026-11-22 사용자 지시 — 점진적 정보 제공)
// 생년월일을 넣으면 년·월·일 기둥, 시각을 넣으면 시 기둥이 열림. 순서는 만세력처럼 시 · 일 · 월 · 년.
const PEEK_COLS = [['hour', '시'], ['day', '일'], ['month', '월'], ['year', '년']];
function PeekStrip({ chart, step }) {
  const day = chart.pillars.day;
  const ij = iljooInfo(day.stem + day.branch);
  const msg =
    step === 2
      ? `${chart.animal}띠, ${ij.ko} 일주예요. ‘${ij.nickname}’ 같은 결이 보여요. 시각을 알려 주면 마지막 두 글자가 열려요.`
      : chart.pillars.hour
        ? '여덟 글자가 모두 모였어요. 태어난 곳으로 실제 해의 시각을 맞추면 끝나요.'
        : '여섯 글자로 풀어 드릴게요. 태어난 곳만 남았어요.';
  return (
    <div className="peek" aria-live="polite">
      <div className="peek-cols" aria-hidden="true">
        {PEEK_COLS.map(([k, l]) => {
          const p = chart.pillars[k];
          return (
            <div key={k} className={`peek-col${k === 'day' ? ' is-day' : ''}`}>
              <span className="peek-label">{l}</span>
              {p ? (
                <>
                  <span className={`peek-g el-${p.stemElement}`}>{p.stem}</span>
                  <span className={`peek-g el-${p.branchElement}`}>{p.branch}</span>
                </>
              ) : (
                <>
                  <span className="peek-g is-empty">?</span>
                  <span className="peek-g is-empty">?</span>
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="peek-msg">{msg}</p>
    </div>
  );
}

// 저장된 정보 한 줄: 큰 글씨(생년월일·성별) / 작은 글씨(양음력·시각·지역) — src/lib/presetText.js

const EMPTY = { calendar: 'solar', leap: false, year: '', month: '', day: '', timeKnown: true, hour: '', minute: '', gender: '', city: 'seoul' };
// 분은 0~59 를 직접 입력 (5분 단위 목록이면 정확한 시각을 못 넣음). 비우면 0분
const CITY_OPTIONS = CITIES.map((c) => ({ value: c.id, label: c.name }));
const STEPS = ['성별', '생년월일', '태어난 시각', '태어난 곳'];
const QUESTIONS = ['성별을 골라 주세요', '언제 태어났나요?', '몇 시에 태어났나요?', '어디에서 태어났나요?'];

// showSaved=false: 저장된 정보 목록 숨김 (마이페이지 등록용), submitLabel: 마지막 버튼 글자
// mine: 마이페이지에 등록한 내 사주 정보(로그인 회원) — 불러오기 목록 맨 위에 '내 정보'로 미리 선택해 둠
// 이름 칸 아래 '전에 입력한 정보' 알약 — 시트를 닫은 뒤 다시 여는 곳 (2026-12-06 사용자 지시: 밑줄 글자 대신 입력 화면에 맞춘 모양)
function LoadChip({ n, onClick }) {
  return (
    <button type="button" className="step-load" onClick={onClick}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </svg>
      <span>전에 입력한 정보로 보기</span>
      <em>{n}</em>
    </button>
  );
}

export default function StepForm({ initial, onSubmit, showSaved = true, submitLabel = '사주 펼쳐 보기', mine = null, preview = false, askName = false, nameQ = '어떻게 불러 드릴까요?', nameSub = '도사가 풀이 글에서 이 이름으로 불러 드려요.' }) {
  const [f, setF] = useState({ ...EMPTY, ...initial });
  const [step, setStep] = useState(0);
  const [nameDone, setNameDone] = useState(!askName); // 이름 단계 (askName 일 때 맨 앞, 필수)
  const total = STEPS.length + (askName ? 1 : 0);
  const nowNo = askName ? (nameDone ? step + 2 : 1) : step + 1;
  const [error, setError] = useState('');
  const [minuteError, setMinuteError] = useState(''); // 분 칸 바로 아래에 보이는 안내
  const [hourError, setHourError] = useState(''); // 시 칸 아래 안내
  const yearRef = useRef(null);
  // 미리보기용 계산 (단계 2부터, 틀린 값이면 숨김) — 저장·전송 없음
  const peek = useMemo(() => {
    if (!preview || step < 2) return null;
    try {
      return computeSaju(step === 2 ? { ...f, timeKnown: false } : f);
    } catch {
      return null;
    }
  }, [preview, step, f]);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));

  useEffect(() => {
    setError('');
    if (step === 1) yearRef.current?.focus();
  }, [step]);

  const check = (data) => {
    try {
      computeSaju(data);
      return true;
    } catch (err) {
      setError(err instanceof SajuInputError ? err.message : '입력값을 다시 확인해 주세요.');
      return false;
    }
  };

  const pickGender = (g) => {
    setF((p) => ({ ...p, gender: g, ...(p.name ? { name: cleanName(p.name) } : {}) }));
    setStep(1);
  };
  // 생년월일만 먼저 검사 (시각은 다음 단계에서)
  const nextFromDate = () => {
    if (!f.year || !f.month || !f.day) return setError('태어난 연·월·일을 모두 넣어 주세요.');
    if (check({ ...f, timeKnown: false })) setStep(2);
  };
  const nextFromTime = () => {
    if (f.timeKnown && f.hour === '') return setError('태어난 시를 적어 주세요(0~23시). 모르면 “시각을 몰라요”를 눌러 주세요.');
    const min = f.minute === '' ? 0 : Number(f.minute);
    if (f.timeKnown && !(min >= 0 && min <= 59)) return setMinuteError('분은 0에서 59까지만 적을 수 있어요.');
    setF((p) => ({ ...p, minute: String(min) }));
    setStep(3);
  };
  const timeUnknown = () => {
    setF((p) => ({ ...p, timeKnown: false, hour: '' }));
    setStep(3);
  };
  // 이 브라우저에 기억해 둔 지난 입력 (2026-12-06 사용자 지시): 이름 단계에서 손잡이 아래 시트로 — 최대 3명, 이름까지
  const [presets, setPresets] = useState(loadPresets);
  const [myInfo, setMyInfo] = useState(mine);
  useEffect(() => setMyInfo(mine), [mine]); // 로그인 정보가 늦게 오면 맞춰 줌
  const hasSaved = showSaved && (presets.length > 0 || !!myInfo);
  const savedCount = Math.min(3, presets.length + (myInfo ? 1 : 0));
  const [sheet, setSheet] = useState(false);
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !hasSaved || (askName && nameDone)) return;
    opened.current = true;
    setSheet(true);
    document.activeElement?.blur?.(); // 휴대폰 키보드가 시트를 가리지 않게
  }, [hasSaved, askName, nameDone]);
  const [pendingPreset, setPendingPreset] = useState(null); // 이름 없는 정보를 골랐을 때 — 이름만 받고 바로 결과로
  const finish = (data) => {
    savePreset(data); // 입력을 마치면 이 브라우저에 바로 기억 (불러오기용)
    onSubmit(data);
  };
  const applyPreset = (x) => {
    const { _mine, ...base } = x; // eslint-disable-line no-unused-vars
    const name = cleanName(base.name) || cleanName(f.name);
    setSheet(false);
    if (askName && name.length < 2) {
      // 이름이 없는 정보(내 정보·예전 기록) — 이름만 적으면 바로 결과로
      setPendingPreset(base);
      return setError('이 정보를 불러왔어요. 불러 드릴 이름만 적어 주세요.');
    }
    const y = askName ? { ...base, name } : base;
    if (check(y)) finish(y); // 불러오면 바로 결과로 (맨 앞으로 다시 기억)
  };

  const submit = (e) => {
    e.preventDefault();
    if (askName && !nameDone) {
      const nm = cleanName(f.name);
      if (nm.length < 2) return setError('이름을 2글자 이상 적어 주세요.');
      if (pendingPreset) {
        const y = { ...pendingPreset, name: nm };
        if (check(y)) finish(y);
        return undefined;
      }
      setF((p) => ({ ...p, name: nm }));
      setError('');
      return setNameDone(true);
    }
    if (step === 1) return nextFromDate();
    if (step === 2) return nextFromTime();
    if (step !== 3) return;
    if (check(f)) finish(f);
  };

  return (
    <form className="steps card" onSubmit={submit} noValidate>
      <div className="steps-head">
        <div className="steps-bar" aria-hidden="true">
          <span style={{ width: `${(nowNo / total) * 100}%` }} />
        </div>
        <p className="steps-count">
          <b>{nowNo}</b> / {total} · {askName && !nameDone ? '이름' : STEPS[step]}
        </p>
      </div>

      {askName && !nameDone ? (
        <div className="step step-name" key="name">
          <h2 className="step-q">{nameQ}</h2>
          {nameSub && <p className="step-name-sub">{nameSub}</p>}
          <input className="step-name-in" type="text" value={f.name || ''} maxLength={10} autoComplete="given-name" autoFocus placeholder="김서연" aria-label="이름" onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} />
          {error && <p className="error" role="alert">{error}</p>}
          {hasSaved && !pendingPreset && <LoadChip n={savedCount} onClick={() => setSheet(true)} />}
        </div>
      ) : (
      <div className="step" key={step}>

        {!askName && step === 0 && hasSaved && <LoadChip n={savedCount} onClick={() => setSheet(true)} />}

        {peek && <PeekStrip chart={peek} step={step} />}

        <h2 className="step-q">{QUESTIONS[step]}</h2>

        {step === 0 && (
          <div className="step-choices">
            {[['female', '여성'], ['male', '남성']].map(([v, l]) => (
              <button key={v} type="button" className={`step-choice${f.gender === v ? ' on' : ''}`} onClick={() => pickGender(v)}>
                {l}
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <>
            <div className="seg seg-sm" role="radiogroup" aria-label="양력·음력">
              {[['solar', '양력'], ['lunar', '음력']].map(([v, l]) => (
                <label key={v} className={f.calendar === v ? 'on' : ''}>
                  <input type="radio" name="calendar" value={v} checked={f.calendar === v} onChange={set('calendar')} />
                  {l}
                </label>
              ))}
            </div>
            <div className="row3">
              <label className="input">
                <input ref={yearRef} inputMode="numeric" maxLength={4} placeholder="1990" value={f.year} onChange={set('year')} aria-label="출생 연도" />
                <span>년</span>
              </label>
              <label className="input">
                <input inputMode="numeric" maxLength={2} placeholder="5" value={f.month} onChange={set('month')} aria-label="출생 월" />
                <span>월</span>
              </label>
              <label className="input">
                <input inputMode="numeric" maxLength={2} placeholder="15" value={f.day} onChange={set('day')} aria-label="출생 일" />
                <span>일</span>
              </label>
            </div>
            {f.calendar === 'lunar' && (
              <label className="check">
                <input type="checkbox" checked={f.leap} onChange={set('leap')} /> 윤달
              </label>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <div className="row2">
              {/* 시도 분처럼 직접 입력 (2026-12-06 사용자 지시 — 드롭다운 대신, 0~23) */}
              <div className="field-with-msg">
                <label className="input">
                  <input
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="14"
                    value={f.timeKnown ? f.hour : ''}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, '');
                      if (v !== '' && Number(v) > 23) {
                        setF((p) => ({ ...p, hour: '', timeKnown: true }));
                        setHourError('0~23으로 적어 주세요. 오후 3시는 15예요.');
                        return;
                      }
                      setHourError('');
                      setError('');
                      setF((p) => ({ ...p, hour: v === '' ? '' : String(Number(v)), timeKnown: true }));
                    }}
                    aria-label="태어난 시 (0~23)"
                    aria-invalid={!!hourError}
                    aria-describedby={hourError ? 'hour-err' : undefined}
                  />
                  <span>시</span>
                </label>
                {hourError && (
                  <p id="hour-err" className="field-msg" role="alert">
                    {hourError}
                  </p>
                )}
              </div>
              <div className="field-with-msg">
              <label className="input">
                <input
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="0"
                  value={f.minute}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '');
                    // 60 이상을 적으면 칸을 비우고 바로 안내
                    if (v !== '' && Number(v) > 59) {
                      setF((p) => ({ ...p, minute: '', timeKnown: true }));
                      setMinuteError('분은 0에서 59까지만 적을 수 있어요.');
                      return;
                    }
                    setMinuteError('');
                    setF((p) => ({ ...p, minute: v, timeKnown: true }));
                  }}
                  aria-label="태어난 분"
                  aria-invalid={!!minuteError}
                  aria-describedby={minuteError ? 'minute-err' : undefined}
                />
                <span>분</span>
              </label>
              {minuteError && (
                <p id="minute-err" className="field-msg" role="alert">
                  {minuteError}
                </p>
              )}
              </div>
            </div>
            <button type="button" className="step-skip" onClick={timeUnknown}>
              시각을 몰라요 <small>시주 없이 여섯 글자로 봐요</small>
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <Select ariaLabel="태어난 곳" value={f.city} onChange={(v) => setF((p) => ({ ...p, city: v }))} options={CITY_OPTIONS} />
            <p className="hint">태어난 곳의 경도로 실제 태양 시각을 맞춰 시주를 정해요. 서울은 표준시보다 약 32분 늦어요.</p>
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
      </div>
      )}

      <div className="steps-nav">
        {(step > 0 || (askName && nameDone)) && (
          <button type="button" className="step-back" onClick={() => (step > 0 ? setStep((s) => s - 1) : setNameDone(false))}>
            이전
          </button>
        )}
        {(step > 0 || (askName && !nameDone)) && (
          <button type="submit" className="btn-primary">
            {askName && !nameDone ? '다음' : step === 3 ? submitLabel : '다음'}
          </button>
        )}
      </div>
      {sheet && (
        <PresetSheet
          presets={presets}
          mine={myInfo}
          onPick={applyPreset}
          onClose={() => setSheet(false)}
          onChange={(list) => {
            setPresets(list);
            if (!list.length && !myInfo) setSheet(false);
          }}
          onMine={setMyInfo}
        />
      )}
    </form>
  );
}
