// 마이페이지 (/my): 상단 닉네임을 누르면 이동. 카드형(항목 이름 · 값 · 버튼 줄) —
// 내 프로필 · 기본 정보(이메일·비밀번호 변경·휴대폰 본인인증 자리(준비중)) · 내 사주 정보(계정에 저장) · 저장된 사주 정보(이 브라우저) · 로그아웃·탈퇴
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import StepForm from '../components/StepForm.jsx';
import CharmBook from './CharmBook.jsx';
import BadgeBoard from '../components/BadgeBoard.jsx';
import PaidRecords from '../components/PaidRecords.jsx';
import PaymentHistory from '../components/PaymentHistory.jsx';
import GrowBoard from '../components/GrowBoard.jsx';
import DiaryBoard from '../components/DiaryBoard.jsx';
import PhoneVerifyModal from '../components/PhoneVerifyModal.jsx';
import ChartTable from '../components/ChartTable.jsx';
import { GlossaryProvider, Help } from '../components/Glossary.jsx';
import { computeSaju, ELEMENT_KO } from '../lib/saju.js';
import PasswordInput from '../components/PasswordInput.jsx';
import { passwordOk } from '../lib/password.js';
import { iljooInfo } from '../lib/iljoo.js';
import MyIcon from '../components/MyIcon.jsx';
import { DOSAS, portraitSrc } from '../lib/dosas.js';

// 프로필 기본 그림 = 도사 얼굴 하나 (2026-12-03 사용자 지시 '아무 도사 이미지나 디폴트로') — 회원번호로 골라 늘 같은 도사
const AVATAR_DOSAS = DOSAS.filter((d) => d.art && !d.supporting);
const avatarOf = (id) => {
  let h = 0;
  for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_DOSAS[h % AVATAR_DOSAS.length];
};
function MyAvatar({ id, size }) {
  const d = avatarOf(id);
  return (
    <span className="my-avatar-img" style={{ width: size, height: size, background: d?.tone?.[1] }} aria-hidden="true">
      {d && <img src={portraitSrc(d, 'face')} alt="" decoding="async" />}
    </span>
  );
}
import { nameError } from '../components/NickSetModal.jsx';
import { loadPresets, removePreset, saveInput, savePartner, savePartnerName } from '../lib/storage.js';
import { copyText, displayLink } from '../lib/share.js';
import { presetMain, presetSub, birthDateText, genderText, ageText } from '../lib/presetText.js';
import { askConfirm, showAlert } from '../components/ConfirmHost.jsx';
import SavedPresets from '../components/SavedPresets.jsx';

// 마이페이지 탭 (주소 /my, /my/saju, /my/charms, /my/support). 풀이 내역 탭은 2026-11-13 사용자 지시로 뺌 (풀이 기억하기 기능은 유지). 세로로 길어지지 않게 기능별로 나눔 (2026-11-13)
const MY_TABS = [
  { id: 'account', label: '계정 정보', to: '/my/account' }, // 2026-12-03: /my 는 프로필 + 메뉴 목록(허브)
  // { id: 'grow', label: '내 천동이', to: '/my/grow' }, // 2026-12-03 사용자 지시로 천동이 캐릭터를 빼며 숨김
  { id: 'diary', label: '운세 일기', to: '/my/diary' }, // 2026-11-19 리텐션 ③
  { id: 'saju', label: '내 사주 정보', to: '/my/saju' },
  { id: 'records', label: '풀이 기록', to: '/my/records' },
  { id: 'badges', label: '내 배지', to: '/my/badges' },
  { id: 'payments', label: '결제 내역', to: '/my/payments' }, // 2026-12-02 '복채' 탭 대신
  // { id: 'charms', label: '부적 도감', to: '/my/charms' }, // 2026-12-03 천동이 시절 페이지 닫음
  { id: 'support', label: '고객센터', to: '/my/support' },
];
const INQ_TYPES = { site: '이용 문의', error: '풀이·계산 오류 신고', ad: '제휴·광고 제안', etc: '기타' };
const fmtDateTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p2 = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

export default function My() {
  const navigate = useNavigate();
  const { auth, openLogin, openContact, inquiryVer, withdraw, logout, setNick, notify } = useOutletContext();
  const { hash } = useLocation();
  const params = useParams();
  // 예전 링크 /my#inquiries 는 고객센터 탭으로
  const tab = hash === '#inquiries' ? 'support' : MY_TABS.some((t) => t.id === params.tab) ? params.tab : 'home';

  // 보낸 궁합 초대 (서버 /api/invite): 상대가 입력하면 '궁합 보기', 기다리는 중이면 링크 복사·지우기
  const [invites, setInvites] = useState(null);
  useEffect(() => {
    if (!auth.user || tab !== 'saju') return;
    fetch('/api/invite', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setInvites(d?.items || []))
      .catch(() => setInvites([]));
  }, [auth.user, tab]);
  const openInvite = (it) => {
    saveInput(it.input);
    savePartner(it.partner);
    savePartnerName('상대'); // 초대받은 사람의 생년월일은 화면에 보이지 않게
    navigate('/result?v=match');
  };
  const copyInvite = async (it) => {
    const ok = await copyText(displayLink(`/match/${it.token}`));
    notify(ok ? '초대 링크를 복사했어요.' : '복사하지 못했어요.', ok ? 'positive' : 'negative');
  };
  const deleteInvite = async (it) => {
    if (!await askConfirm('이 궁합 초대를 지울까요? 링크도 더 이상 열리지 않아요.')) return;
    const r = await fetch(`/api/invite?token=${encodeURIComponent(it.token)}`, { method: 'DELETE' }).catch(() => null);
    if (r?.ok) setInvites((l) => l.filter((x) => x.token !== it.token));
  };

  // 내 문의내역 (서버 /api/inquiry). 문의를 새로 보내면 inquiryVer 가 바뀌어 다시 읽음
  const [inqs, setInqs] = useState(null);
  const [openInq, setOpenInq] = useState(null);
  useEffect(() => {
    if (!auth.user) return;
    fetch('/api/inquiry', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setInqs(d?.inquiries || []))
      .catch(() => setInqs([]));
  }, [auth.user, inquiryVer]);
  // 답변 알림 메일 링크(/my#inquiries)로 들어오면 문의내역으로 스크롤
  useEffect(() => {
    if (hash === '#inquiries' && inqs) document.getElementById('inquiries')?.scrollIntoView({ block: 'start' });
  }, [hash, inqs]);
  const [profile, setProfile] = useState(null);
  const [presets, setPresets] = useState(loadPresets);
  const [editing, setEditing] = useState(false); // 내 사주 정보 등록·수정 중
  const [birthMsg, setBirthMsg] = useState('');

  useEffect(() => {
    if (!auth.user) return;
    fetch('/api/auth/me?full=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setProfile(d?.user || null))
      .catch(() => {});
  }, [auth.user]);

  // 내 사주 정보 저장(계정) / 삭제
  const saveBirth = async (input) => {
    setBirthMsg('');
    const r = await fetch('/api/auth/birth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (!r?.ok) return setBirthMsg(d?.error || '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    setProfile((pf) => ({ ...(pf || auth.user), birth: d.birth }));
    setEditing(false);
    setPresets(loadPresets()); // 입력 화면이 이 브라우저 목록에도 기억해 둠
    setBirthMsg('내 사주 정보를 저장했어요.');
  };
  const deleteBirth = async () => {
    if (!await askConfirm('저장된 내 사주 정보를 지울까요?')) return;
    const r = await fetch('/api/auth/birth', { method: 'DELETE' }).catch(() => null);
    if (r?.ok) {
      setProfile((pf) => ({ ...(pf || auth.user), birth: null }));
      setBirthMsg('내 사주 정보를 지웠어요.');
    } else setBirthMsg('지우지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  };


  // 사이트 닉네임 변경 (중복 금지, 2~8자 — 2026-12-03) → 계정에 저장, 상단에도 바로 반영
  const [nickEdit, setNickEdit] = useState(false);
  const [nickDraft, setNickDraft] = useState('');
  const [nickErr, setNickErr] = useState('');
  const [nickSaving, setNickSaving] = useState(false);
  const [nickSuggest, setNickSuggest] = useState('천둥의 별빛 7'); // 입력칸에 회색으로 보이는 랜덤 닉네임 (비우고 저장하면 이 이름)
  const startNick = () => {
    setNickDraft('');
    setNickErr('');
    setNickEdit(true);
  };
  const saveNick = async (e) => {
    e.preventDefault();
    const bad = nameError(nickDraft); // 2026-12-03: 닉네임 대신 이름 (겹쳐도 됨)
    if (bad) return setNickErr(bad);
    setNickSaving(true);
    setNickErr('');
    const r = await fetch('/api/auth/name', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: nickDraft.trim() }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setNickSaving(false);
    if (!r?.ok) return setNickErr(d?.error || '바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    setNick(d.nick);
    setNickEdit(false);
  };

  // 비밀번호 변경 (이메일 회원만): 지금 비밀번호 확인 → 새 비밀번호(규칙은 src/lib/password.js) → 서버 /api/auth/email/password
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCur, setPwCur] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwNew2, setPwNew2] = useState('');
  const [pwErr, setPwErr] = useState({ field: '', text: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwDone, setPwDone] = useState('');
  const openPw = () => {
    setPwCur('');
    setPwNew('');
    setPwNew2('');
    setPwErr({ field: '', text: '' });
    setPwDone('');
    setPwOpen(true);
  };
  const savePw = async (e) => {
    e.preventDefault();
    if (!pwCur) return setPwErr({ field: 'current', text: '지금 비밀번호를 입력해 주세요.' });
    if (!passwordOk(pwNew)) return setPwErr({ field: 'password', text: '비밀번호 조건을 모두 맞춰 주세요.' });
    if (pwNew === pwCur) return setPwErr({ field: 'password', text: '지금 비밀번호와 다른 비밀번호를 정해 주세요.' });
    if (pwNew !== pwNew2) return setPwErr({ field: 'password2', text: '비밀번호가 서로 달라요.' });
    setPwBusy(true);
    setPwErr({ field: '', text: '' });
    const r = await fetch('/api/auth/email/password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ current: pwCur, password: pwNew }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setPwBusy(false);
    if (!r?.ok) return setPwErr({ field: d?.field || '', text: d?.error || '바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.' });
    setPwOpen(false);
    setPwDone('비밀번호를 바꿨어요.');
  };
  const [phoneMsg, setPhoneMsg] = useState('');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneNow, setPhoneNow] = useState(undefined); // 인증·변경 직후 보여 줄 가린 번호
  const pwMsg = (f) => (pwErr.field === f ? pwErr.text : '');

  if (!auth.ready) return <section className="my" />;

  if (!auth.user) {
    return (
      <section className="my">
        <h1 className="start-title">마이페이지</h1>
        <div className="my-sec card my-empty">
          <p>로그인하면 내 정보를 볼 수 있어요.</p>
          <button type="button" className="btn-primary inline" onClick={openLogin}>
            로그인
          </button>
        </div>
      </section>
    );
  }

  const p = profile || auth.user;
  const isEmail = (profile?.provider || auth.user.provider) === 'email';
  let myChart = null;
  if ((tab === 'saju' || tab === 'home') && p.birth && !editing) {
    try {
      myChart = computeSaju(p.birth);
    } catch {
      myChart = null;
    }
  }
  return (
    <section className="my">
      {tab === 'home' ? (
        <MyHub p={p} chart={myChart} phone={phoneNow ?? p.phone} onLogout={() => logout().then(() => navigate('/'))} onWithdraw={() => withdraw().then((ok) => ok && navigate('/'))} />
      ) : (
        <header className="my-subhead">
          <Link to="/my" className="my-back" aria-label="마이페이지로">
            <MyIcon name="back" />
          </Link>
          <h1>{MY_TABS.find((t) => t.id === tab)?.label}</h1>
        </header>
      )}
      <div className="my-layout">
        <div className="my-main">
      {tab === 'account' && (
        <>
      {/* 내 프로필: 이미지(천동이) · 닉네임 */}
      <div className="my-sec card">
        <h2 className="my-sec-title">내 프로필</h2>
        <div className="my-row">
          <span className="my-row-label">이미지</span>
          <span className="my-row-value">
            <span className="my-avatar" aria-hidden="true">
              <MyAvatar id={p.id || p.joinedAt || p.nick} size={64} />
            </span>
          </span>
        </div>
        <div className="my-row">
          <span className="my-row-label">이름</span>
          {nickEdit ? (
            <form className="my-row-value my-nick-form" onSubmit={saveNick}>
              <label className="visually-hidden" htmlFor="my-nick">
                이름
              </label>
              <input
                id="my-nick"
                className="contact-input"
                value={nickDraft}
                maxLength={10}
                autoFocus
                autoComplete="name"
                onChange={(e) => setNickDraft(e.target.value)}
                placeholder="예: 김서연"
                aria-invalid={!!nickErr}
                aria-describedby={nickErr ? 'my-nick-err' : undefined}
              />
              <div className="my-nick-actions">
                <button type="submit" className="btn-primary inline" disabled={nickSaving}>
                  {nickSaving ? '저장 중…' : '저장'}
                </button>
                <button type="button" className="my-link" onClick={() => setNickEdit(false)}>
                  취소
                </button>
              </div>
              {nickErr && (
                <p id="my-nick-err" className="field-msg">
                  {nickErr}
                </p>
              )}
            </form>
          ) : (
            <>
              <b className="my-row-value">{auth.user.nick || '사주천문 회원'}</b>
              <button type="button" className="my-set" onClick={startNick}>
                변경
              </button>
            </>
          )}
        </div>
      </div>

      {/* 기본 정보: 가입 방법 · 이메일 · 비밀번호(이메일 회원만) */}
      <div className="my-sec card">
        <h2 className="my-sec-title">기본 정보</h2>
        {isEmail && (
          <div className="my-row">
            <span className="my-row-label">이메일</span>
            <span className="my-row-value my-break">{p.email || '-'}</span>
          </div>
        )}
        {isEmail && (
          <div className="my-row">
            <span className="my-row-label">비밀번호</span>
            <span className="my-row-value my-dots" aria-label="저장된 비밀번호">
              ●●●●●●●●
            </span>
            {!pwOpen && (
              <button type="button" className="my-set" onClick={openPw}>
                변경
              </button>
            )}
          </div>
        )}
        {isEmail && pwOpen && (
          <form className="my-pw" onSubmit={savePw} noValidate>
            <PasswordInput id="my-pw-cur" label="지금 비밀번호" value={pwCur} onChange={(e) => setPwCur(e.target.value)} error={pwMsg('current')} placeholder="지금 비밀번호 입력" autoComplete="current-password" />
            <PasswordInput id="my-pw-new" label="새 비밀번호" rules value={pwNew} onChange={(e) => setPwNew(e.target.value)} error={pwMsg('password')} placeholder="새 비밀번호 입력" />
            <PasswordInput
              id="my-pw-new2"
              label="새 비밀번호 확인"
              value={pwNew2}
              onChange={(e) => setPwNew2(e.target.value)}
              error={pwMsg('password2') || (pwNew2 && pwNew !== pwNew2 ? '비밀번호가 서로 달라요.' : '')}
              placeholder="한 번 더 입력"
              okText={pwNew2 && pwNew === pwNew2 && passwordOk(pwNew) ? '비밀번호가 같아요.' : ''}
            />
            {pwErr.text && !['current', 'password', 'password2'].includes(pwErr.field) && <p className="field-msg">{pwErr.text}</p>}
            <div className="my-pw-actions">
              <button type="submit" className="btn-primary inline" disabled={pwBusy}>
                {pwBusy ? '저장 중…' : '비밀번호 바꾸기'}
              </button>
              <button type="button" className="my-link" onClick={() => setPwOpen(false)}>
                취소
              </button>
            </div>
          </form>
        )}
        {pwDone && (
          <p className="my-msg" role="status">
            {pwDone}
          </p>
        )}
        {/* 휴대폰 번호 (2026-11-19): 결제할 때 쓰는 번호 — 문자 인증했거나 관리자가 등록한 번호(/api/auth/me 의 가린 번호). 인증·변경은 PhoneVerifyModal */}
        <div className="my-row">
          <span className="my-row-label">휴대폰 번호</span>
          <span className={`my-row-value${(phoneNow ?? p.phone) ? '' : ' my-muted'}`}>{(phoneNow ?? p.phone) || '인증 전'}</span>
          <button type="button" className="my-set" onClick={() => { setPhoneMsg(''); setPhoneOpen(true); }}>
            {(phoneNow ?? p.phone) ? '변경' : '인증하기'}
          </button>
        </div>
        {phoneMsg && (
          <p className="my-msg" role="status">
            {phoneMsg}
          </p>
        )}
        <PhoneVerifyModal
          open={phoneOpen}
          mode="manage"
          onClose={() => setPhoneOpen(false)}
          onDone={(ph) => {
            setPhoneNow(ph);
            setPhoneOpen(false);
            setPhoneMsg('휴대폰 번호를 인증했어요. 결제할 때 이 번호를 써요.');
          }}
        />
      </div>

      {/* 로그아웃은 상단 닉네임 메뉴로 옮김 */}
      <div className="my-foot">
        <button type="button" className="my-withdraw" onClick={() => withdraw().then((ok) => ok && navigate('/'))}>
          회원 탈퇴
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
        </>
      )}

      {tab === 'saju' && (
        <>
      {/* 내 사주 정보 (계정에 저장 — 다른 기기에서도 그대로) */}
      <div className="my-sec card">
        <div className="my-sec-head">
          <h2 className="my-sec-title">내 사주 정보</h2>
          {!editing &&
            (p.birth ? (
              <div className="my-sec-btns">
                <button type="button" className="my-set" onClick={() => setEditing(true)}>
                  수정
                </button>
                <button type="button" className="my-set" onClick={deleteBirth}>
                  삭제
                </button>
              </div>
            ) : (
              <button type="button" className="my-set" onClick={() => setEditing(true)}>
                등록
              </button>
            ))}
        </div>
        {editing ? (
          <p className="my-sec-note">아래에서 입력하고 저장해 주세요.</p>
        ) : p.birth ? (
          <>
            <div className="my-row my-row-tight">
              <span className="my-row-label">생년월일</span>
              <span className="my-row-value">
                {birthDateText(p.birth)} · {genderText(p.birth)}
                {ageText(p.birth) && <span className="my-age">({ageText(p.birth)})</span>}
              </span>
            </div>
            <div className="my-row my-row-tight">
              <span className="my-row-label">출생</span>
              <span className="my-row-value my-row-sub">{presetSub(p.birth)}</span>
            </div>
            {/* 내 만세력 (2026-11-13 사용자 요청) — 등록한 정보로 이 화면에서 계산, 서버로 보내지 않음 */}
            {myChart && (
              <GlossaryProvider>
                <div className="my-chart">
                  <h3 className="my-chart-title">
                    내 만세력 <Help term="사주원국" label="사주 원국" />
                    <small>
                      나를 나타내는 글자 <b className={`el-${myChart.dayMaster.element}`}>{myChart.dayMaster.stem}({myChart.dayMaster.ko}{ELEMENT_KO[myChart.dayMaster.element]})</b>
                    </small>
                  </h3>
                  <ChartTable chart={myChart} />
                </div>
              </GlossaryProvider>
            )}
          </>
        ) : (
          <p className="my-sec-note">생년월일과 태어난 시각을 등록하면 다른 기기에서도 바로 내 사주를 볼 수 있어요.</p>
        )}
        {editing && (
          <div className="my-edit">
            <StepForm initial={p.birth || undefined} showSaved={false} submitLabel="저장하기" onSubmit={saveBirth} />
            <button type="button" className="my-link" onClick={() => setEditing(false)}>
              취소
            </button>
          </div>
        )}
        {birthMsg && (
          <p className="my-msg" role="status">
            {birthMsg}
          </p>
        )}
      </div>

      {/* 이 브라우저에만 기억한 사주 정보 */}
      <div className="my-sec card">
        <h2 className="my-sec-title">
          저장된 사주 정보
        </h2>
        {/* 입력 화면 불러오기와 같은 카드 UI — 카드나 연필을 누르면 수정·삭제 (2026-11-15 사용자 지시) */}
        <SavedPresets key={presets.length} mine={null} manage />
      </div>
        </>
      )}

      {tab === 'grow' && (
      <div className="my-sec card">
        <GrowBoard />
      </div>
      )}

      {tab === 'diary' && (
      <div className="my-sec card">
        <DiaryBoard />
      </div>
      )}

      {tab === 'payments' && (
      <div className="my-sec card">
        <PaymentHistory />
      </div>
      )}

      {tab === 'records' && (
      <div className="my-sec card">
        <PaidRecords />
      </div>
      )}

      {tab === 'badges' && (
      <div className="my-sec card">
        <BadgeBoard />
      </div>
      )}

      {tab === 'charms' && (
      <div className="my-sec card">
        <CharmBook embedded />
      </div>
      )}

      {tab === 'saju' && invites && invites.length > 0 && (
      <div className="my-sec card">
        <h2 className="my-sec-title">
          보낸 궁합 초대 <small>상대가 링크에서 생년월일시를 넣으면 여기서 궁합을 볼 수 있어요</small>
        </h2>
        <ul className="saved-list">
          {invites.map((it) => {
            const done = !!it.partner;
            const expired = !done && it.exp < Date.now();
            return (
              <li key={it.token} className="saved-item">
                {done ? (
                  <button type="button" className="saved-load" onClick={() => openInvite(it)}>
                    <span className="saved-text">
                      <b>궁합 <span className="hist-person">{presetMain(it.input)} & 초대받은 분</span></b>
                      <span>상대가 입력했어요 · {fmtDate(it.doneAt)}</span>
                    </span>
                    <span className="saved-go">궁합 보기</span>
                  </button>
                ) : (
                  <div className="saved-load is-static">
                    <span className="saved-text">
                      <b>궁합 초대 <span className="hist-person">{presetMain(it.input)}</span></b>
                      <span className="hist-wait">{expired ? '링크가 만료됐어요' : `상대를 기다리는 중 · ${fmtDate(new Date(it.exp).toISOString())}까지`}</span>
                    </span>
                    {!expired && (
                      <button type="button" className="my-set" onClick={() => copyInvite(it)}>
                        링크 복사
                      </button>
                    )}
                  </div>
                )}
                <button type="button" className="saved-del" aria-label="궁합 초대 지우기" onClick={() => deleteInvite(it)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      )}

      {tab === 'support' && (
      /* 고객센터 · 내 문의내역: 접수일 · 유형 · 답변 상태. 누르면 내용과 답변을 펼침 */
      <div className="my-sec card" id="inquiries">
        <div className="my-sec-head">
          <h2 className="my-sec-title">내 문의내역</h2>
          <button type="button" className="my-set" onClick={openContact}>
            문의하기
          </button>
        </div>
        {inqs === null ? (
          <p className="my-sec-note">불러오는 중…</p>
        ) : inqs.length === 0 ? (
          <p className="my-sec-note">아직 남긴 문의가 없어요.</p>
        ) : (
          <ul className="inq-list">
            {inqs.map((q) => {
              const on = openInq === q.id;
              return (
                <li key={q.id} className={`inq-item${on ? ' is-open' : ''}`}>
                  <button type="button" className="inq-head" aria-expanded={on} onClick={() => setOpenInq(on ? null : q.id)}>
                    <span className={`inq-badge${q.answer ? ' is-done' : ''}`}>{q.answer ? '답변 완료' : '답변 대기'}</span>
                    <span className="inq-title">{q.message}</span>
                    <span className="inq-meta">
                      {INQ_TYPES[q.type] || '문의'} · {fmtDate(q.createdAt)}
                    </span>
                  </button>
                  {on && (
                    <div className="inq-body">
                      {/* 상세 정보 표 */}
                      <dl className="inq-info">
                        <dt>유형</dt>
                        <dd>{INQ_TYPES[q.type] || '문의'}</dd>
                        <dt>접수일시</dt>
                        <dd>{fmtDateTime(q.createdAt)}</dd>
                        <dt>상태</dt>
                        <dd className={q.answer ? 'is-done' : ''}>{q.answer ? '답변 완료' : '답변 대기'}</dd>
                        <dt>답변일시</dt>
                        <dd>{q.answeredAt ? fmtDateTime(q.answeredAt) : '-'}</dd>
                      </dl>
                      <span className="inq-sub">문의 내용</span>
                      <p className="inq-msg">{q.message}</p>
                      {q.answer ? (
                        <div className="inq-answer">
                          <span className="inq-answer-label">운영자 답변 ·{fmtDate(q.answeredAt)}</span>
                          <p>{q.answer}</p>
                        </div>
                      ) : (
                        <p className="inq-wait">답변을 준비하고 있어요. 보통 영업일 기준 2~3일 안에 답변드려요.</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      )}
        </div>
      </div>
    </section>
  );
}

// 마이페이지 첫 화면 (2026-12-03 사용자 참고 이미지 — 프로필 카드 + 묶음별 메뉴 줄). 문구·항목은 사주천문 기능에 맞게.
const HUB_GROUPS = [
  { title: '', items: [{ icon: 'book', label: '풀이 기록', to: '/my/records' }, { icon: 'saju', label: '내 사주 정보', to: '/my/saju' }] },
  { title: '나의 기록', items: [{ icon: 'diary', label: '운세 일기', to: '/my/diary' }, { icon: 'badge', label: '내 배지', to: '/my/badges' }, { icon: 'receipt', label: '결제 내역', to: '/my/payments' }] },
];
function MyHub({ p, chart, phone, onLogout, onWithdraw }) {
  const b = p.birth;
  const il = chart ? iljooInfo(chart.pillars.day.stem + chart.pillars.day.branch) : null;
  const time = b && (b.timeKnown ? `${String(b.hour).padStart(2, '0')}:${String(b.minute || 0).padStart(2, '0')}` : '시간 모름');
  return (
    <div className="my-hub">
      <h1 className="my-hub-title">내 프로필</h1>
      {!b && (
        <Link to="/my/saju" className="my-hint">
          <MyIcon name="spark" />
          내 사주 정보를 등록하면 바로 내 사주를 볼 수 있어요
        </Link>
      )}
      <div className="my-pcard">
        <div className="my-pcard-top">
          <MyAvatar id={p.id || p.joinedAt || p.nick} size={76} />
          <div className="my-pcard-id">
            <p className="my-pcard-name">
              <b>{p.nick}</b>
              {il && <span className="my-tag"># {il.ko} 일주</span>}
            </p>
            {b ? (
              <>
                <p className="my-pcard-sub">
                  {b.year}.{String(b.month).padStart(2, '0')}.{String(b.day).padStart(2, '0')} [{b.calendar === 'lunar' ? '음력' : '양력'}]<i aria-hidden="true" />{b.gender === 'male' ? '남성' : '여성'}
                </p>
                <p className="my-pcard-sub2">{time}{il ? ` · ${il.nickname}` : ''}</p>
              </>
            ) : (
              <p className="my-pcard-sub2">아직 등록한 사주 정보가 없어요</p>
            )}
          </div>
        </div>
        <Link to="/my/account" className="my-pcard-edit">
          프로필 편집
        </Link>
      </div>

      {HUB_GROUPS.map((g, i) => (
        <section key={i} className="my-menu">
          {g.title && <h2>{g.title}</h2>}
          <ul>
            {g.items.map((it) => (
              <li key={it.to}>
                <Link to={it.to}>
                  <MyIcon name={it.icon} />
                  <span>{it.label}</span>
                  <MyIcon name="chev" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="my-menu">
        <h2>계정 설정</h2>
        <ul>
          <li>
            <Link to="/my/account" className="is-two">
              <MyIcon name="user" />
              <span>
                이름
                <small>{p.nick}</small>
              </span>
              <MyIcon name="chev" />
            </Link>
          </li>
          <li>
            <Link to="/my/account" className="is-two">
              <MyIcon name="phone" />
              <span>
                휴대폰 번호
                <small>{phone || '인증 전'}</small>
              </span>
              <MyIcon name="chev" />
            </Link>
          </li>
        </ul>
      </section>

      <section className="my-menu">
        <h2>안내 및 문의</h2>
        <ul>
          <li>
            <Link to="/my/support">
              <MyIcon name="chat" />
              <span>문의하기 · 내 문의내역</span>
              <MyIcon name="chev" />
            </Link>
          </li>
          <li>
            <Link to="/terms">
              <MyIcon name="doc" />
              <span>이용약관</span>
              <MyIcon name="chev" />
            </Link>
          </li>
          <li>
            <Link to="/privacy">
              <MyIcon name="lock" />
              <span>개인정보 처리방침</span>
              <MyIcon name="chev" />
            </Link>
          </li>
        </ul>
      </section>

      <div className="my-hub-foot">
        <button type="button" onClick={onLogout}>로그아웃</button>
        <i aria-hidden="true" />
        <button type="button" onClick={onWithdraw}>회원 탈퇴</button>
      </div>
    </div>
  );
}
