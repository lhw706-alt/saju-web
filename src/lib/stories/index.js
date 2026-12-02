// 이야기 맛보기 대본 모음 (2026-12-02 사용자 지시: 홍선 도령 연애·재회처럼 모든 도사 풀이로) — 형식은 SCHEMA.md
// 순수 데이터라 화면·서버(topics.js·storyScripts.js)가 같이 씀. 연애·재회는 storyScripts.js 에 따로 있음.
import { ITEMS as A } from './cheondung-heukjeop.js';
import { ITEMS as B } from './wolha.js';
import { ITEMS as C } from './jaun.js';
import { ITEMS as D } from './mansuk.js';
import { ITEMS as E } from './cheongmyeong-seorin.js';

export const STORY_DOMAINS = { ...A, ...B, ...C, ...D, ...E };

// 풀이 책 장 id 앞글자 (상품·기록 id 앞글자와 같음) — 바꾸면 예전 기록과 이어지지 않음
export const BOOK_PREFIX = { health: 'hb', spirit: 'sp', marriage: 'mr', remarry: 'rm', child: 'cd', family: 'fm', money: 'mn', career: 'cr', year: 'yr', month: 'mo' };
