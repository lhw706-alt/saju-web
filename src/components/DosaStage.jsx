// 도사가 영상처럼 움직이는 무대 (이야기 맞이·입력·읽는 중 화면이 같이 씀 — 2026-12-03 사용자 지시)
// dosas.js video: true 면 public/dosa/v/<id>.mp4, 아니면 그림 + 천천히 다가오기·숨쉬기·빛·꽃잎
import { useMemo } from 'react';
import { portraitSrc, portraitVideo } from '../lib/dosas.js';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function DosaStage({ dosa, className = '' }) {
  const video = portraitVideo(dosa);
  const petals = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 1.3) % 9, dur: 7 + (i % 5) * 1.6, size: 7 + (i % 4) * 3 })), []);
  return (
    <div className={`dtalk-art dstage${className ? ` ${className}` : ''}`} aria-hidden="true">
      {video ? (
        <video src={video} poster={portraitSrc(dosa, 'face')} autoPlay muted loop playsInline />
      ) : (
        <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />
      )}
      <span className="dstage-light" />
      {!reduced() && (
        <span className="dstage-petals">
          {petals.map((p, i) => (
            <i key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
          ))}
        </span>
      )}
    </div>
  );
}

