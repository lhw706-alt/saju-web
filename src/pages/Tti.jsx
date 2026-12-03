// 오늘의 띠별 운세 (/tti, 2026-11-14) — 입력 없이 누구나 보는 12띠 오늘 운세.
// 서버(netlify/functions/tti-daily.mjs)가 하루 한 번 만든 글을 모두에게 같게 보여 줌. 만드는 중이면 3초마다 다시 물음.
// 위쪽 12띠 캐릭터를 누르면 그 띠로 이동. 맨 아래 '내 사주로 자세히' → 생년월일 입력 → 오늘의 운세.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DarkPage from '../components/DarkPage.jsx';
import { zodiacSvg } from '../brand/zodiacArt.js';
import { dosaById, portraitSrc } from '../lib/dosas.js';
import ResultShare from '../components/ShareRow.jsx';
import { trackEvent } from '../lib/analytics.js';

const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
const BRANCH = { 쥐: '子', 소: '丑', 호랑이: '寅', 토끼: '卯', 용: '辰', 뱀: '巳', 말: '午', 양: '未', 원숭이: '申', 닭: '酉', 개: '戌', 돼지: '亥' };
const WEEK = '일월화수목금토';
const dateTitle = (ymd) => {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  return y ? `${m}월 ${d}일 ${WEEK[new Date(y, m - 1, d).getDay()]}요일` : '';
};

export default function Tti() {
  const navigate = useNavigate();
  const [res, setRes] = useState(null); // { date, day, status, data } | { error }

  useEffect(() => {
    let alive = true;
    let timer = 0;
    let tries = 0;
    const load = async () => {
      const r = await fetch('/api/tti-daily', { cache: 'no-store' }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!alive) return;
      if (!r?.ok || !d) return setRes({ error: d?.error || '오늘의 띠별 운세를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.' });
      setRes(d);
      if (d.status === 'pending' && tries++ < 30) timer = setTimeout(load, 3000);
    };
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  const jump = (a) => {
    trackEvent('tti_pick', { animal: a });
    document.getElementById(`tti-${a}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const ready = res?.status === 'ready' && res.data;

  // 2026-12-03 사용자 지시: 띠별 운세도 이야기 레포트(.srep)와 같은 어두운 긴 글 — 카드 상자·나침반 대신 글로
  const seorin = dosaById('seorin');
  return (
    <DarkPage dosa="seorin" className="nm-rep">
      <article className="tti-dk">
        <p className="srep-who">{res?.date ? `${dateTitle(res.date)} · 오늘의 일진 ${res.day?.ko}(${res.day?.ganzhi})일` : '오늘의 띠별 운세'}</p>
        <h1 className="srep-title">
          오늘, 열두 띠에게
          <br />
          닿는 하늘의 기운
        </h1>
        <figure className="srep-art">
          <img src={portraitSrc(seorin, 'face')} alt={`${seorin.name} 그림`} decoding="async" />
        </figure>
        <div className="srep-intro">
          <p>같은 날이라도 하늘의 기운은 띠마다 조금씩 다르게 닿아요. 내 띠를 눌러 오늘의 결을 읽어 보세요. 태어난 해에 따라 나이별로도 나눠 드릴게요.</p>
        </div>

        <nav className="tti-picker" aria-label="띠 고르기">
          {ANIMALS.map((a) => (
            <button key={a} type="button" onClick={() => jump(a)} disabled={!ready}>
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: zodiacSvg(a, 'good') }} />
              {a}
            </button>
          ))}
        </nav>

        {!res && <p className="srep-wait">서린 천기가 오늘의 기운을 펼치고 있어요…</p>}
        {res?.status === 'pending' && <p className="srep-wait">서린 천기가 오늘의 12띠 운세를 쓰고 있어요. 조금만 기다려 주세요.</p>}
        {res?.error && (
          <div className="notice">
            <p>{res.error}</p>
          </div>
        )}

        {ready &&
          ANIMALS.map((a) => {
            const v = res.data[a] || {};
            const l = v.lucky || {};
            const lucky = [l['색'] && ['행운의 색은', l['색']], l['숫자'] && ['숫자는', l['숫자']], l['방향'] && ['방향은', l['방향']]].filter(Boolean);
            return (
              <section key={a} id={`tti-${a}`} className="srep-sec tti-dk-sec">
                <h2>
                  <span className="tti-dk-ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: zodiacSvg(a, 'good') }} />
                  {a}띠 <span className="tti-dk-han">{BRANCH[a]}</span>
                </h2>
                {v.summary && <p className="tti-dk-sum">{v.summary}</p>}
                {Object.entries(v.ages || {}).map(([yy, t]) => (
                  <p key={yy} className="tti-dk-age">
                    <strong>{yy}년생</strong> {t}
                  </p>
                ))}
                {lucky.length > 0 && (
                  <p className="tti-dk-lucky">
                    {lucky.map(([k, val], i) => (
                      <span key={k}>
                        {i ? ', ' : ''}
                        {k} <strong>{String(val).trim()}</strong>
                      </span>
                    ))}
                    이에요.
                  </p>
                )}
              </section>
            );
          })}

        <section className="srep-sec nm-rep-next">
          <h2>더 알고 싶다면</h2>
          <p className="tti-dk-note">띠 운세는 같은 띠라면 모두 같아요. 내 생년월일시로 보면 더 자세해요.</p>
          <button
            type="button"
            className="nm-rep-main"
            onClick={() => {
              trackEvent('content_click', { content: 'today', from: 'tti' });
              navigate('/story/today');
            }}
          >
            내 사주로 오늘의 운세 보기
          </button>
        </section>
        {ready && (
          <ResultShare
            title="오늘의 띠별 운세를 나눠 보세요"
            path="/story/tti"
            kakao={{ title: '서린 천기가 본 오늘의 띠별 운세', description: '12띠 오늘 운세와 나이별 운세를 확인해 보세요.', button: '띠별 운세 보기' }}
          />
        )}
      </article>
    </DarkPage>
  );
}
