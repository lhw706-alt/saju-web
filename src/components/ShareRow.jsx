// 공유 버튼 줄: 노란 카카오톡(누구나, 2026-11-14) · 링크 복사. 오늘의 운세 · 사주 결과 하단에서 함께 씀
// kakao: sendKakao 에 넘길 카드 내용, path: 링크 복사·카드가 여는 사이트 안 경로
import { useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { copyText, displayLink, sendKakao, snapshotOf, makeShareLink } from '../lib/share.js';
import { myName } from '../lib/callName.js';
import { trackEvent } from '../lib/analytics.js';

// getPath: 누를 때 공유할 주소를 만들어 주는 함수(결과 공유 링크) — 없으면 path 그대로
export function ShareButtons({ kakao, path = '/', getPath, loggedIn, onNeedLogin, onNotice, event = 'share', label }) {
  const resolve = async () => {
    if (!getPath) return path;
    try {
      return await getPath();
    } catch {
      return path; // 저장이 안 되면 예전처럼 도사 대화창으로
    }
  };
  const shareKakao = async () => {
    // 2026-11-14: 카카오톡 공유는 비회원도 (퍼지는 통로라 막지 않음). loggedIn·onNeedLogin 은 예전 호출과 맞추려고 남겨 둠
    try {
      const p = await resolve();
      await sendKakao({ ...kakao, ...(p !== path ? { button: '결과 보기' } : {}), path: p });
      trackEvent(event, { method: 'kakao' });
    } catch (e) {
      onNotice?.(e?.message === 'no key' ? '카카오톡 공유는 준비중이에요.' : '카카오톡 공유를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.', e?.message === 'no key' ? undefined : 'negative');
    }
  };
  const copyLink = async () => {
    const ok = await copyText(displayLink(await resolve()));
    onNotice?.(ok ? '링크를 복사했어요.' : '복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.', ok ? 'positive' : 'negative');
    if (ok) trackEvent(event, { method: 'link' });
  };
  return (
    <div className="share-row" role="group" aria-label={label || '공유하기'}>
      <button type="button" className="share-btn is-kakao" onClick={shareKakao} aria-label="카카오톡으로 공유하기">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#000" d="M12 3C6.48 3 2 6.58 2 11c0 2.85 1.86 5.35 4.66 6.77l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.08 1.08.12 1.64.12 5.52 0 10-3.58 10-8S17.52 3 12 3z" />
        </svg>
      </button>
      <button type="button" className="share-btn is-link" onClick={copyLink} aria-label="링크 복사하기">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
          <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
        </svg>
      </button>
    </div>
  );
}

// 결과 화면 맨 아래 공유 카드 (Outlet 안에서 씀 → 로그인 상태·토스트는 Layout 에서)
// item 을 주면 '결과 공유 링크'(/s/:id) — 이 칸이 들어 있는 글(article)에 보이는 풀이를 모아 저장 (2026-12-03)
export default function ResultShare({ kakao, path = '/', title = '천둥도사의 풀이를 나눠 보세요', item, names = [] }) {
  const { auth, openLogin, notify } = useOutletContext();
  const ref = useRef(null);
  const made = useRef(null);
  const getPath = item
    ? async () => {
        if (made.current) return made.current;
        const root = ref.current?.closest('article') || ref.current?.closest('.srep') || document.body;
        made.current = await makeShareLink(snapshotOf(root, { item, names: [myName(), ...names] }));
        return made.current;
      }
    : undefined;
  return (
    <section className="result-share" ref={ref}>
      <p className="result-share-title">{title}</p>
      <ShareButtons kakao={kakao} path={path} getPath={getPath} loggedIn={!!auth.user} onNeedLogin={openLogin} onNotice={notify} event="result_share" />
    </section>
  );
}
