// 이야기 맛보기 — 궁합·신년운세 방식 (2026-12-03 사용자 지시: 결혼운부터 시작해 연애·재회까지 이야기 12개 모두)
// 이야기마다 다른 것은 아래 CFG 하나(맛보기 장 제목·한마디·프로필 카드·10년·12달 계산). 새 이야기를 넣으려면 CFG 에 추가 + Story.jsx DOMAIN_ITEMS.
// 장마다 '제N장 · 풀이 목록 · 도사 한마디' + 계산 그림(배우자 자리 프로필·앞으로 10년·앞으로 12달),
// 풀이 책 네 장은 잠긴 장(LockCard)으로 → 끝은 사주 요약 → PDF 모자이크 → 풀이 책 미리 보기 → 읽고 나면 → 결제 영역.
// 맛보기 글은 모두 고정 대본 + 계산값(src/lib/stories/*.js, 풀이 비용 0원). 결제 뒤에는 예전처럼 /result?v=book&t=:item 풀이 책.
import ReadProgress from './ReadProgress.jsx';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { portraitSrc, faceSrc, productArtSrc } from '../lib/dosas.js';
import { storyFacts } from '../lib/storyScripts.js';
import { BOOK_PART_IDS, topicById } from '../lib/topics.js';
import { PRODUCTS, shownWon } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';
import { myName, nameDeep } from '../lib/callName.js';
import PayButton, { usePayReturn } from './PayButton.jsx';
import NotePeek from './NotePeek.jsx';
import WispIntro, { WispEmbers, wispStart } from './WispIntro.jsx';
import StoryAnalyze, { analyzedKey, wasAnalyzed } from './StoryAnalyze.jsx';
import { Blur, Glance } from './StoryReport.jsx';
import { ChapterCard, LockCard, SummaryBox, PayPackage, BookTeaser, BookPreview } from './LifeVisuals.jsx';
import { SpouseSeat, FamilySeat, ChildSeat, YearSeat, HealthSeat, SpiritSeat, MoneySeat, CareerSeat, MonthSeat, FlowYears, FlowMonths, marriageScore, reunionScore, familyScore, childScore, yearScore, remarryScore, healthScore, spiritScore, moneyScore, careerScore } from './DomainVisuals.jsx';

const loverOf = (chart) => (chart.input.gender === 'male' ? ['정재', '편재'] : ['정관', '편관']);
const CFG = {
  love: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 연애', items: ['태어난 날의 기운', '연애에서 빛나는 점', '나도 모르게 되풀이하는 습관', '연애 자리와 인연의 별'], say: '부채를 펼쳐 볼까요. 당신이 어떤 사람인지부터 봐야 사랑도 보여요.' },
      { say: '가장 많은 기운이 연애에서 어떻게 드러나는지, 장면으로 짚어 드릴게요.' },
      { items: ['마음이 머무는 자리', '끌리는 사람과 부딪히는 이유', '스스로에게 물어볼 질문'], say: '마음이 머무는 자리를 보면, 왜 그 사람에게 끌리는지 보여요.' },
      { title: '이 기운이 연애에서 만드는 장면', items: ['이 기운이 연애에서 만드는 장면', '같은 끝을 피하는 법'], say: '듣기 좋은 말만 하면 부채가 안 펴져요. 약한 곳도 그대로 말할게요.' },
      { title: '인연이 움직이는 때', items: [rep.year.h, '앞으로 10년 인연 흐름', '앞으로 열두 달의 흐름'], say: '인연도 때가 있어요. 언제 다가가고 언제 기다릴지 알려 드릴게요.' },
    ],
    extra: [{ items: ['분위기와 첫인상', '눈빛과 말투', '애정 표현과 스킨십의 결'], say: '당신은 몰라도, 상대는 먼저 알아보는 게 있어요.' }],
    seatTitle: '연애 자리 프로필',
    Seat: SpouseSeat,
    monthDef: (chart) => ({ good: loverOf(chart), care: 'clash', goodLabel: '인연의 별이 뜨는 달', careLabel: '마음이 흔들리기 쉬운 달' }),
    years: { score: marriageScore, eyebrow: '緣 · 인연이 움직이는 해', title: '앞으로 10년 인연 흐름', kinds: { up: { label: '인연', line: '새 사람이 눈에 들어오거나 관계가 깊어지기 쉬운 해' }, mid: { label: '다지기', line: '나를 다듬으며 인연을 기다리기 좋은 해' }, down: { label: '흔들림', line: '마음이 흔들려 오해가 생기기 쉬운 해' } }, note: '그해 간지에 인연의 별이 있는지, 태어난 날 아래 글자(배우자 자리)와 합·충이 생기는지로 계산했어요. 만남을 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 연애 흐름', goodWhy: '인연의 별이 들어와요', careWhy: '배우자 자리가 흔들려 오해가 생기기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 인연의 별 달·흔들리는 달과 같은 계산이에요.' },
  },
  reunion: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 관계', items: ['태어난 날의 기운', '관계에서 빛나는 점', '나도 모르게 되풀이하는 습관', '인연 자리와 인연의 별'], say: '지난 일을 탓하려는 게 아니에요. 당신이 어떤 사람인지부터 봐요.' },
      { say: '가장 많은 기운이 지난 관계에서 어떻게 드러났을지, 장면으로 짚어 드릴게요.' },
      { items: ['마음이 머무는 자리', '그 사람에게 끌렸던 이유', '스스로에게 물어볼 질문'], say: '그 사람에게 끌렸던 이유도 여기서 시작됐을 수 있어요.' },
      { title: '이 기운이 관계에서 만든 엇갈림', items: ['상대가 느꼈을 마음', '같은 끝을 피하는 법'], say: '듣기 좋은 말만 하진 않을게요. 엇갈린 곳도 그대로 말할게요.' },
      { title: '다시 말이 오가는 때', items: [rep.year.h, '앞으로 10년 관계의 흐름', '앞으로 열두 달의 흐름'], say: '연락할 때와 기다릴 때를 알면 덜 다쳐요.' },
    ],
    seatTitle: '인연 자리 프로필',
    Seat: SpouseSeat,
    monthDef: () => ({ good: ['식신', '상관'], care: (x) => ['정인', '편인'].includes(x.branchGod), goodLabel: '말이 오가기 쉬운 달', careLabel: '마음을 정리하기 좋은 달' }),
    years: { score: reunionScore, eyebrow: '緣 · 다시 말이 오가는 해', title: '앞으로 10년 관계의 흐름', kinds: { up: { label: '닿음', line: '마음을 꺼내 말하기 쉬운 해' }, mid: { label: '정리', line: '나를 돌아보고 정리하기 좋은 해' }, down: { label: '엇갈림', line: '말이 엇갈리기 쉬워 서두르지 말 해' } }, note: '그해 간지에 마음을 말로 꺼내는 기운(식신·상관)이 있는지, 배우자 자리와 합·충이 생기는지로 계산했어요. 다시 만남을 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 관계 흐름', goodWhy: '마음을 말로 꺼내기 쉬운 기운이에요', careWhy: '마음을 채우고 정리하는 기운이에요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 말이 오가는 달·정리하기 좋은 달과 같은 계산이에요.' },
  },
  marriage: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 결혼', items: ['태어난 날의 기운', '결혼에서 빛나는 점', '나도 모르게 생기는 습관', '배우자 자리와 인연의 별'], say: '먼저 당신이 어떤 사람인지부터 봐요. 집은 사람을 닮으니까요.' },
      { say: '가장 많은 기운이 결혼에서 어떻게 드러나는지, 장면으로 짚어 드릴게요.' },
      { items: ['마음이 머무는 자리', '이 자리와 잘 맞는 사람', '스스로에게 물어볼 질문'], say: '배우자 자리에 어떤 기운이 앉아 있는지 보면, 편한 사람이 보여요.' },
      { items: ['이 기운이 결혼에서 만드는 장면', '굳어지기 전에 할 일'], say: '듣기 좋은 말만 하면 실이 엉켜요. 약한 곳도 그대로 말할게요.' },
      { title: '결혼 이야기가 움직이는 때', items: [rep.year.h, '앞으로 10년 결혼 흐름', '앞으로 열두 달의 흐름'], say: '때를 알면 서두르지도, 놓치지도 않아요.' },
    ],
    Seat: SpouseSeat,
    years: { score: marriageScore, eyebrow: '婚 · 결혼 이야기가 움직이는 해', title: '앞으로 10년 결혼 흐름', kinds: { up: { label: '인연', line: '관계가 한 걸음 나아가기 쉬운 해' }, mid: { label: '다지기', line: '서두르지 않고 나를 정리하기 좋은 해' }, down: { label: '흔들림', line: '마음이 흔들려 큰 결정은 천천히 할 해' } }, note: '그해 간지에 인연의 별이 있는지, 태어난 날 아래 글자(배우자 자리)와 합·충이 생기는지로 계산했어요. 결혼 시기를 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 결혼 흐름', goodWhy: '약속의 기운이 들어와요', careWhy: '배우자 자리가 흔들려 오해가 생기기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 그달 기운에 인연·약속의 별이 들어오는지, 배우자 자리와 부딪치는지로 계산했어요.' },
  },
  remarry: {
    free: (rep) => [
      { title: '여덟 글자로 본 다시 시작하는 나', items: ['태어난 날의 기운', '다시 시작하는 힘', '나도 모르게 다시 하는 습관', '배우자 자리와 인연의 별'], say: '지난 일은 탓하지 않아요. 다시 서는 힘부터 같이 봐요.' },
      { say: '가장 많은 기운이 새 출발에서 어떻게 드러나는지, 장면으로 짚어 드릴게요.' },
      { items: ['마음이 머무는 자리', '이 자리와 잘 맞는 사람', '스스로에게 물어볼 질문'], say: '이번엔 어떤 사람 곁이 편한지, 자리를 보면 보여요.' },
      { items: ['이 기운이 새 출발에서 만드는 장면', '문을 닫기 전에 할 일'], say: '듣기 좋은 말만 하면 실이 또 엉켜요. 약한 곳도 그대로 말할게요.' },
      { title: '새 인연이 움직이는 때', items: [rep.year.h, '앞으로 10년 인연의 흐름', '앞으로 열두 달의 흐름'], say: '서두르지도 닫아 두지도 않게, 때를 알려 드릴게요.' },
    ],
    Seat: SpouseSeat,
    years: { score: remarryScore, eyebrow: '緣 · 새 인연이 움직이는 해', title: '앞으로 10년 인연의 흐름', kinds: { up: { label: '새 인연', line: '새 사람이 눈에 들어오기 쉬운 해' }, mid: { label: '다지기', line: '나를 다시 세우기 좋은 해' }, down: { label: '쉼', line: '지난 감정이 올라오기 쉬워 천천히 갈 해' } }, note: '그해 간지에 인연의 별이 있는지, 배우자 자리와 합·충이 생기는지로 계산했어요. 재혼 시기를 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 인연 흐름', goodWhy: '인연의 별이 들어와요', careWhy: '배우자 자리가 흔들려 지난 감정이 올라오기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 새 인연 달·쉬어 갈 달과 같은 계산이에요.' },
  },
  health: {
    free: (rep) => [
      { title: '여덟 글자로 본 몸의 바탕', items: ['태어난 날의 기운', '타고난 몸의 장점', '나도 모르게 무리하는 습관', '몸의 리듬 프로필'], say: '아픈 데를 맞히려는 게 아니다. 네 몸의 리듬을 보자는 거지.' },
      { say: '가장 많은 기운이 몸의 리듬에서 어떻게 드러나는지 짚어 주마.' },
      { items: ['마음이 머무는 자리', '그 자리가 몸에 주는 신호', '스스로에게 물어볼 질문'], say: '마음이 지치면 몸이 먼저 안다.' },
      { items: ['이 기운이 생활에서 만드는 장면', '처지기 전에 할 일'], say: '좋은 말만 해서는 쉬질 않더라. 약한 곳도 그대로 말하마.' },
      { title: '쉬어 갈 때와 힘낼 때', items: [rep.year.h, '앞으로 10년 컨디션 흐름', '앞으로 열두 달의 흐름'], say: '무리할 때를 알면 덜 지친다.' },
    ],
    Seat: HealthSeat,
    years: { score: healthScore, eyebrow: '康 · 미리 살피는 생활 리듬', title: '앞으로 10년 컨디션 흐름', kinds: { up: { label: '회복', line: '쉬면 금방 기운이 차는 해' }, mid: { label: '보통', line: '지금의 리듬을 지키면 좋은 해' }, down: { label: '무리 주의', line: '일정을 줄이고 쉼을 먼저 챙길 해' } }, note: '그해 간지에 채워 주는 기운(인성)·부담을 주는 기운(관성)이 있는지, 태어난 날 아래 글자와 부딪치는지로 본 생활 리듬이에요. 병을 진단하거나 예측하지 않아요.' },
    months: { title: '달마다의 컨디션 흐름', goodWhy: '채워 주는 기운이 들어와요', careWhy: '내 자리가 흔들려 무리하기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 병을 진단하지 않는 생활 리듬이에요.' },
  },
  spirit: {
    free: (rep) => [
      { title: '여덟 글자로 본 낮과 밤의 나', items: ['태어난 날의 기운', '그림자가 준 선물', '나도 모르게 반복하는 마음', '낮의 얼굴과 밤의 마음'], say: '겁낼 것 없어요. 남들이 모르는 당신 마음을 같이 들여다볼 뿐이에요.' },
      { say: '가장 많은 기운 뒤에 숨은 마음을 장면으로 짚어 드릴게요.' },
      { items: ['가까운 사이에서 나오는 마음', '그 마음이 오해받는 이유', '스스로에게 물어볼 질문'], say: '가까운 사람 앞에서 나오는 얼굴이 진짜일 때가 많아요.' },
      { items: ['이 마음이 쌓이면 생기는 장면', '무거워지기 전에 할 일'], say: '듣기 좋은 말만 하진 않을게요. 그늘도 그대로 보여 드려요.' },
      { title: '마음이 맑아지는 때', items: [rep.year.h, '앞으로 10년 마음의 흐름', '앞으로 열두 달의 흐름'], say: '생각이 깊어지는 때를 알면 덜 휘둘려요.' },
    ],
    Seat: SpiritSeat,
    years: { score: spiritScore, eyebrow: '影 · 마음이 맑아지는 해', title: '앞으로 10년 마음의 흐름', kinds: { up: { label: '맑음', line: '마음을 들여다보고 꺼내기 좋은 해' }, mid: { label: '보통', line: '지금의 마음 습관을 지키면 좋은 해' }, down: { label: '생각 많음', line: '생각이 깊어지기 쉬워 혼자 끌어안지 말 해' } }, note: '그해 간지에 마음을 들여다보고 꺼내는 기운(인성·식신)이 있는지, 태어난 날 아래 글자와 부딪치는지로 계산했어요. 운명을 정하는 숫자는 아니에요.' },
    months: { title: '달마다의 마음 흐름', goodWhy: '마음을 들여다보기 좋은 기운이에요', careWhy: '내 자리가 흔들려 생각이 깊어지기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 달과 같은 계산이에요.' },
  },
  money: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 돈 그릇', items: ['태어난 날의 기운', '돈에서 타고난 힘', '나도 모르게 돈이 새는 습관', '돈의 그릇 프로필'], say: '곳간부터 열어 봅시다. 얼마나 크고 어디가 새는지요.' },
      { say: '가장 많은 기운이 돈 앞에서 어떻게 움직이는지, 장면으로 짚어 드릴게요.' },
      { items: ['가까운 사이와 돈', '돈이 섞이기 쉬운 장면', '스스로에게 물어볼 질문'], say: '돈은 사람 사이로 새는 경우가 제일 많아요.' },
      { items: ['이 기운이 돈에서 만드는 장면', '굳기 전에 할 일'], say: '듣기 좋은 말로는 곳간이 안 차요. 약한 곳도 그대로 말할게요.' },
      { title: '돈이 들어오는 때와 새는 때', items: [rep.year.h, '앞으로 10년 재물 흐름', '앞으로 열두 달의 흐름'], say: '들어올 때 모으고, 샐 때 묶어 두면 돼요.' },
    ],
    Seat: MoneySeat,
    years: { score: moneyScore, eyebrow: '財 · 돈이 들어오고 새는 해', title: '앞으로 10년 재물 흐름', kinds: { up: { label: '들어옴', line: '들어오는 돈의 길이 넓어지는 해' }, mid: { label: '지킴', line: '지키는 만큼 남는 해' }, down: { label: '샘', line: '나가는 돈을 단단히 묶어야 할 해' } }, note: '그해 간지에 돈의 별(재성)·나가는 돈의 기운(겁재)이 있는지, 태어난 날 아래 글자와 부딪치는지로 계산했어요. 투자 판단이나 금액을 정하는 숫자는 아니에요.' },
    months: { title: '달마다의 돈 흐름', goodWhy: '돈의 별이 들어와요', careWhy: '나가는 돈의 기운이 들어와요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 들어오는 달·조심할 달과 같은 계산이에요.' },
  },
  career: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 일', items: ['태어난 날의 기운', '일에서 타고난 힘', '일에서 나도 모르게 반복하는 습관', '일의 모양 프로필'], say: '어떤 일을 하느냐보다, 어떤 방식으로 할 때 빛나는지부터 봐요.' },
      { say: '가장 많은 기운이 일터에서 어떻게 드러나는지, 장면으로 짚어 드릴게요.' },
      { items: ['동료와 나의 자리', '부딪힘이 생기는 장면', '스스로에게 물어볼 질문'], say: '일은 결국 사람과 하는 거라서요.' },
      { items: ['이 기운이 일에서 만드는 장면', '붙잡히기 전에 할 일'], say: '듣기 좋은 말로는 자리가 안 바뀌어요. 약한 곳도 그대로 말할게요.' },
      { title: '옮길 때와 머물 때', items: [rep.year.h, '앞으로 10년 일의 흐름', '앞으로 열두 달의 흐름'], say: '기회가 오는 해와 버틸 해를 미리 알아 두세요.' },
    ],
    Seat: CareerSeat,
    years: { score: careerScore, eyebrow: '業 · 일에서 기회가 오는 해', title: '앞으로 10년 일의 흐름', kinds: { up: { label: '기회', line: '자리와 기회가 열리기 쉬운 해' }, mid: { label: '다짐', line: '실력을 다지며 갈 해' }, down: { label: '신중', line: '큰 결정은 한 번 더 따져 볼 해' } }, note: '그해 간지에 일의 기회를 여는 기운(관성·식신)이 있는지, 태어난 달(사회의 자리)과 합·충이 생기는지로 계산했어요. 이직·합격을 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 일 흐름', goodWhy: '일에서 기회를 여는 기운이에요', careWhy: '내 자리가 흔들려 결정이 엇갈리기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 기회 달·미룰 달과 같은 계산이에요.' },
  },
  month: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 한 달', items: ['태어난 날의 기운', '이번 달 나의 힘', '한 달에 나도 모르게 반복하는 습관', '이번 달 기운 프로필'], say: '하늘의 바람은 달마다 바뀌어요. 이번 달 바람부터 읽어 볼게요.' },
      { say: '가장 많은 기운이 한 달 안에서 어떻게 움직이는지 짚어 드릴게요.' },
      { items: ['한 달의 기분을 정하는 사람', '그 사람을 알아보는 법', '스스로에게 물어볼 질문'], say: '한 달의 날씨는 곁에 있는 사람이 정할 때가 많아요.' },
      { items: ['같은 달이 반복되는 장면', '흐름을 끊는 작은 일'], say: '듣기 좋은 말만 하진 않아요. 약한 곳도 그대로 짚을게요.' },
      { title: '달마다 바뀌는 바람', items: [rep.year.h, '앞으로 열두 달의 흐름'], say: '달력에 시작할 달과 쉬어 갈 달을 표시해 두세요.' },
    ],
    Seat: MonthSeat,
    years: null,
    months: { title: '달마다의 흐름', goodWhy: '새로 시작하기 좋은 기운이에요', careWhy: '내 자리가 흔들려 쉬어 가며 정리할 때예요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 시작할 달·쉬어 갈 달과 같은 계산이에요.' },
  },
  year: {
    free: (rep) => [
      { title: '여덟 글자로 본 나의 한 해', items: ['태어난 날의 기운', '올해 나를 밀어 주는 힘', '한 해에 나도 모르게 반복하는 습관', '올해의 기운과 지금의 10년'], say: '새해를 보기 전에, 올해가 당신에게 어떤 해인지부터 짚어 봐요.' },
      { say: '가장 많은 기운이 올해 어떻게 움직이는지, 장면으로 짚어 드릴게요.' },
      { items: ['올해 곁에서 힘이 되는 사람', '그 사람을 알아보는 법', '스스로에게 물어볼 질문'], say: '누구와 함께 가느냐가 한 해의 속도를 바꿔요.' },
      { items: ['이 기운이 한 해에 만드는 장면', '흐름을 놓치기 전에 할 일'], say: '듣기 좋은 말만 해서는 계획이 서지 않아요. 약한 곳도 그대로 짚을게요.' },
      { title: '밀고 나갈 때와 쉬어 갈 때', items: [rep.year.h, '앞으로 10년 한 해 한 해의 흐름', '앞으로 열두 달의 흐름'], say: '달리는 달과 숨 고르는 달, 달력에 미리 적어 두세요.' },
    ],
    Seat: YearSeat,
    years: { score: yearScore, eyebrow: '歲 · 해마다 바뀌는 바람', title: '앞으로 10년 한 해 흐름', kinds: { up: { label: '힘 받음', line: '계획을 꺼내 밀고 나가기 좋은 해' }, mid: { label: '보통', line: '하던 일을 다지며 가면 좋은 해' }, down: { label: '정리', line: '속도를 늦추고 정리하며 갈 해' } }, note: '그해 간지에 힘을 보태는 기운(정관·정재·정인·식신)이 있는지, 태어난 날 아래 글자와 합·충이 생기는지로 계산했어요. 결과를 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 한 해 흐름', goodWhy: '힘을 보태는 기운이 들어와요', careWhy: '내 자리가 흔들려 일이 엉키기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 밀고 나갈 달·정리할 달과 같은 계산이에요.' },
  },
  child: {
    free: (rep) => [
      { title: '여덟 글자로 본 부모로서의 나', items: ['태어난 날의 기운', '부모로서 빛나는 점', '아이 앞에서 나도 모르게 나오는 습관', '자녀 자리와 자녀의 별'], say: '차 한잔 하면서 봐요. 아이보다 부모 마음이 먼저 보이거든요.' },
      { say: '가장 많은 기운이 아이 앞에서 어떻게 드러나는지, 장면으로 짚어 줄게요.' },
      { items: ['집 안에서의 나', '아이가 보는 나의 모습', '스스로에게 물어볼 질문'], say: '아이는 부모의 집 안 얼굴을 제일 먼저 배워요.' },
      { items: ['이 기운이 아이 앞에서 만드는 장면', '아이 마음이 닫히기 전에 할 일'], say: '듣기 좋은 말만 하면 할매가 아니지. 약한 곳도 그대로 말할게요.' },
      { title: '아이와 마음이 통하는 때', items: [rep.year.h, '앞으로 10년 아이와의 흐름', '앞으로 열두 달의 흐름'], say: '언제 다가가고 언제 기다릴지, 때를 알려 줄게요.' },
    ],
    Seat: ChildSeat,
    years: { score: childScore, eyebrow: '子 · 아이와 마음이 통하는 해', title: '앞으로 10년 아이와의 흐름', kinds: { up: { label: '통함', line: '마음을 표현하고 함께 시작하기 좋은 해' }, mid: { label: '보통', line: '지금의 리듬을 지키면 편한 해' }, down: { label: '조심', line: '말다툼이 잦기 쉬워 한 박자 기다릴 해' } }, note: '그해 간지에 마음을 표현하는 기운(식신·상관)이 있는지, 자녀 자리(태어난 시)와 합이 되는지, 태어난 날 아래 글자와 부딪치는지로 계산했어요. 아이가 생기는 때를 장담하는 숫자는 아니에요.' },
    months: { title: '달마다의 아이와의 흐름', goodWhy: '마음을 표현하는 기운이 들어와요', careWhy: '내 자리가 흔들려 말이 날카로워지기 쉬워요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 잘 통하는 달·조심할 달과 같은 계산이에요.' },
  },
  family: {
    free: (rep) => [
      { title: '여덟 글자로 본 우리 집과 나', items: ['태어난 날의 기운', '가족 안에서 빛나는 점', '집에서 나도 모르게 나오는 습관', '부모·형제 자리'], say: '밥은 먹었어요? 먼저 당신이 어떤 사람인지부터 봐요.' },
      { say: '가장 많은 기운이 집에서 어떻게 드러나는지, 할매가 장면으로 짚어 줄게요.' },
      { items: ['가까운 자리에서의 나', '가족이 나를 오해하는 이유', '스스로에게 물어볼 질문'], say: '가까운 사람 앞에서 나오는 모습이 진짜 당신이에요.' },
      { items: ['이 기운이 집에서 만드는 장면', '마음이 굳기 전에 할 일'], say: '좋은 말만 하면 할매가 아니지. 약한 곳도 그대로 말할게요.' },
      { title: '우리 집 흐름이 바뀌는 때', items: [rep.year.h, '앞으로 10년 가족 흐름', '앞으로 열두 달의 흐름'], say: '언제 먼저 손 내밀지, 언제 말을 아낄지 알려 줄게요.' },
    ],
    Seat: FamilySeat,
    years: { score: familyScore, eyebrow: '家 · 가족과 가까워지는 해', title: '앞으로 10년 가족 흐름', kinds: { up: { label: '가까움', line: '서먹했던 사이가 풀리기 쉬운 해' }, mid: { label: '보통', line: '지금의 거리를 지키면 편한 해' }, down: { label: '조심', line: '돈과 말로 부딪히기 쉬워 한 박자 쉬어 갈 해' } }, note: '그해 간지에 보살핌·형제의 기운(인성·비견)이 있는지, 돈과 말로 부딪히는 기운(겁재)이 있는지, 태어난 달(부모·형제 자리)과 부딪치는지로 계산했어요.' },
    months: { title: '달마다의 가족 흐름', goodWhy: '보살핌·형제의 기운이 들어와요', careWhy: '돈과 말로 부딪히기 쉬운 기운이에요', note: '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 맛보기 요약의 가까워지는 달·조심할 달과 같은 계산이에요.' },
  },
};
export const DOMAIN_ITEMS = Object.keys(CFG);

// 풀이 책(결제 뒤)·PDF 에 넣는 계산 그림 — 맛보기에서 가렸던 칸·나머지 해와 달까지 모두 펼침 (2026-12-03 사용자 지시)
export function DomainCharts({ item, st, chart }) {
  const cfg = CFG[item];
  if (!cfg || !st?.report) return null;
  const f = storyFacts(chart);
  const md = cfg.monthDef ? cfg.monthDef(chart) : st.months;
  const Seat = cfg.Seat;
  return (
    <section className="sbook-charts" aria-label="계산 그림">
      <h2 className="sbook-charts-h">한눈에 보는 계산 그림</h2>
      <Glance chart={chart} f={f} />
      <Seat chart={chart} f={f} open {...(cfg.seatTitle ? { title: cfg.seatTitle } : {})} />
      {cfg.years && <FlowYears chart={chart} score={cfg.years.score(chart)} eyebrow={cfg.years.eyebrow} title={cfg.years.title} kinds={cfg.years.kinds} note={cfg.years.note} open />}
      {md && <FlowMonths f={f} months={md} title={cfg.months.title} goodLabel={md.goodLabel} goodWhy={cfg.months.goodWhy} careLabel={md.careLabel} careWhy={cfg.months.careWhy} note={cfg.months.note} open />}
    </section>
  );
}
const subsOf = (id) => (topicById(id)?.format.match(/^### .*/gm) || []).map((x) => x.replace(/^###\s*/, ''));

export default function DomainStory({ item: ITEM, st, dosa, chart, input }) {
  const cfg = CFG[ITEM];
  const navigate = useNavigate();
  const { auth, openLogin } = useOutletContext() || {};
  const member = auth?.ready ? !!auth.user : null;
  usePayReturn(); // 결제창에서 취소하고 돌아오면 안내 + 결제 칸으로 (2026-12-06)
  const f = storyFacts(chart);
  const name = myName();
  const who = name ? `${name}님` : '당신';
  const rep = nameDeep(st.report(f), name);
  const won = shownWon(ITEM);
  const inp = chart.input;
  const bookUrl = `/result?v=book&t=${ITEM}`;
  const cta = st.cta || `${st.book.title} 받기`;
  const aKey = analyzedKey(ITEM, inp);
  const [reading, setReading] = useState(() => !wasAnalyzed(aKey));
  const [lit, setLit] = useState(wispStart); // 도깨비불: 0 보는 중 · 1 펼치는 중 · 2 다 펼침 (결제창에서 돌아오면 2 — 다시 안 보임)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [reading]);
  // 관리자 '사주 본 기록' (2026-12-10) — 맛보기 글이 펼쳐지면 한 번 알림(생년월일·이름은 안 보냄)
  useEffect(() => {
    if (reading || lit < 2) return;
    fetch('/api/view', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item: ITEM }), keepalive: true }).catch(() => {});
  }, [reading, lit < 2]);

  const toPay = (from = 'lock') => {
    trackEvent('story_book', { item: ITEM, from });
    document.getElementById('srep-pay')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const hideTo = () => toPay('blur');
  const style = { '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] };

  if (reading)
    return (
      <div className="srep" style={style}>
        <StoryAnalyze item={ITEM} f={f} dosa={dosa} storeKey={aKey} onDone={() => setReading(false)} />
      </div>
    );

  const [core, palace] = rep.stories;
  const bookIds = BOOK_PART_IDS[ITEM] || [];
  const bookCh = rep.chapters.map((c, i) => ({ ...c, title: c.h.replace(/^\d+장\.?\s*/, ''), subs: subsOf(bookIds[i]) }));
  // 맛보기 다섯 장 (고정 대본) — 2·3·4장 제목은 대본 제목 그대로
  const free = cfg.free(rep);
  const FREE = [free[0], { title: core.h, items: core.steps.map((x) => x.h), ...free[1] }, { title: palace.h, ...free[2] }, { ...free[3], title: rep.warning.h }, free[4]];
  const Seat = cfg.Seat;
  const extra = rep.stories.slice(2); // 연애 '세 번째 이야기(매력)' 같은 더 있는 이야기
  const N = extra.length; // 뒤 장 번호가 그만큼 밀림
  const md = cfg.monthDef ? cfg.monthDef(chart) : st.months;
  const shortTitle = st.title;

  return (
    <div className={`srep nm-rep${lit ? ' is-lit' : ''}`} style={style}>
      <div className="srep-top">
        <button type="button" onClick={() => navigate('/')} aria-label="나가기">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        <p>
          {dosa.name} <span>{dosa.hanja}</span>
        </p>
      </div>
      {lit > 0 && <WispEmbers element={chart.dayMaster.element} />}
      {lit > 1 && <ReadProgress color={dosa.tone[0]} />}
      {lit < 2 && <WispIntro chart={chart} name={name} tone={dosa.tone[0]} who={dosa.name} onOpen={() => setLit(1)} onDone={() => setLit(2)} />}

      <article className="srep-body">
        <p className="srep-who">
          {name && `${name}님 · `}
          {inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {f.stem.image} 같은 사람 · {st.head}
        </p>
        <h1 className="srep-title">{rep.hook}</h1>
        <figure className="srep-art">
          <img src={faceSrc(dosa, ITEM)} alt={`${dosa.name} 그림`} decoding="async" />
        </figure>
        <div className="srep-intro">
          {rep.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <blockquote className="srep-quote">{rep.quote}</blockquote>
        {/* 적어 주신 고민 — 도사의 첫마디 + 풀이 책에서 답할 것 (2026-12-06) */}
        <NotePeek item={ITEM} input={input} dosa={dosa} name={name} onPay={() => toPay('note')} />

        {/* 제1장 — 여덟 글자로 본 나의 결혼 */}
        <section className="srep-sec lfv-sec">
          <ChapterCard no={1} {...FREE[0]} dosa={st.dosa} />
          <div className="lfv-text">
            {rep.base.ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <Seat chart={chart} f={f} open={false} {...(cfg.seatTitle ? { title: cfg.seatTitle } : {})} />
        </section>
        <Glance chart={chart} f={f} />

        {/* 제2장 — 가장 많은 기운 */}
        <section className="srep-sec lfv-sec srep-story">
          <ChapterCard no={2} {...FREE[1]} dosa={st.dosa} />
          {core.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <ol className="srep-steps">
            {core.steps.map((x) => (
              <li key={x.h}>
                <h3>{x.h}</h3>
                {x.ps.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </li>
            ))}
          </ol>
        </section>

        {/* 제3장 — 배우자 자리 */}
        <section className="srep-sec lfv-sec srep-story">
          <ChapterCard no={3} {...FREE[2]} dosa={st.dosa} />
          {palace.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {palace.q && (
            <p className="srep-ask">
              스스로에게 물어보세요.
              <strong>“{palace.q}”</strong>
            </p>
          )}
        </section>

        {/* 더 있는 이야기 (연애: 상대가 먼저 알아보는 매력) */}
        {extra.map((s, i) => (
          <section key={s.h} className="srep-sec lfv-sec srep-story">
            <ChapterCard no={4 + i} title={s.h} {...(cfg.extra?.[i] || { items: [], say: '' })} dosa={st.dosa} />
            {s.ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {s.hidden && (
              <>
                <h3 className="srep-sub">{s.hiddenLabel}</h3>
                <Blur toPay={hideTo}>{s.hidden}</Blur>
              </>
            )}
          </section>
        ))}

        {/* 조심할 것 */}
        <section className="srep-sec lfv-sec srep-story srep-warn">
          <ChapterCard no={4 + N} {...FREE[3]} dosa={st.dosa} />
          {rep.warning.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Blur toPay={hideTo}>{rep.warning.hidden}</Blur>
        </section>

        {/* 제5장 — 때 */}
        <section className="srep-sec lfv-sec">
          <ChapterCard no={5 + N} {...FREE[4]} dosa={st.dosa} />
          {rep.year.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {cfg.years && <FlowYears chart={chart} score={cfg.years.score(chart)} eyebrow={cfg.years.eyebrow} title={cfg.years.title} kinds={cfg.years.kinds} note={cfg.years.note} open={false} onOpen={() => toPay('years')} />}
          <FlowMonths f={f} months={md} title={cfg.months.title} goodLabel={md.goodLabel} goodWhy={cfg.months.goodWhy} careLabel={md.careLabel} careWhy={cfg.months.careWhy} note={cfg.months.note} open={false} onOpen={() => toPay('months')} />
        </section>

        {/* 풀이 책 네 장 — 잠긴 장 */}
        {bookCh.map((c, i) => (
          <section key={c.h} className="srep-sec lfv-sec">
            <ChapterCard no={i + 1} label={`풀이 책 ${i + 1}장`} title={c.title} items={c.subs.length ? c.subs : c.ps} say={c.ps[0]} dosa={st.dosa} />
            <div className="lfv-peek">
              <p className="srep-blur" aria-hidden="true">
                {c.hidden} {who}의 여덟 글자에 맞춰 {dosa.name}의 말로 장면처럼 이어서 풀어 드려요.
              </p>
              <LockCard hooks={c.subs.slice(0, 3)} label={`${c.title} 펼쳐 보기`} onOpen={() => toPay('lock')} />
            </div>
          </section>
        ))}

        {/* 끝 — 연애·재회와 같은 순서: 요약 → PDF 모자이크 → 풀이 책 미리 보기 → 읽고 나면 → 결제 영역 */}
        <SummaryBox title={`${who}의 ${shortTitle} 요약`} groups={rep.summary} open={false} />
        <BookTeaser item={ITEM} dosa={dosa} art={productArtSrc(ITEM)} title={st.book.title} chapters={bookCh.map((c) => c.title)} who={who} />
        <BookPreview
          title={st.book.title}
          chapters={bookCh.map((c, i) => ({ h: c.h, line: c.ps[0], hidden: c.hidden, more: `이 장 전체 약 3,400자 · 소제목 ${c.subs.length || 4}개` }))}
          after={rep.after}
        />
        <PayPackage
          dosa={dosa}
          item={ITEM}
          eyebrow={won > 0 ? `${shortTitle} 전체 풀이` : `${shortTitle} 전체 풀이 · 지금은 무료`}
          title={`${dosa.name}의 ${st.book.title}`}
          lead={`여기까지는 계산한 글자들로 읽은 맛보기예요. 풀이 책에서는 ${dosa.name}${(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 여덟 글자 전체와 10년·올해의 흐름을 함께 놓고, 아래 장들을 ${who}의 사주에 맞춰 처음부터 새로 써 드려요.`}
          chapters={bookCh.map((c) => c.title)}
          perChar={3400}
          won={won}
          cta={cta}
          member={member}
          button={
            <PayButton
              order={{ kind: 'product', item: ITEM, input, returnTo: bookUrl }}
              won={won}
              label={cta}
              member={member}
              openLogin={openLogin}
              loginReason={`로그인하면 ${st.book.title}을 받아 마이페이지에 보관할 수 있어요.`}
              onOwned={() => navigate(bookUrl)}
              onBefore={() => trackEvent('story_book', { item: ITEM, from: 'pay' })}
              className="srep-paybtn"
            />
          }
          note={won > 0 ? '한 번 결제하면 같은 사람의 풀이 책은 다시 볼 때 결제가 들지 않고, 마이페이지 ‘풀이 기록’에 남아요.' : '지금은 결제 없이 무료로 받을 수 있어요. 로그인하면 마이페이지 ‘풀이 기록’에 남아 언제든 다시 보고 PDF로 저장할 수 있어요.'}
        />
      </article>
    </div>
  );
}
