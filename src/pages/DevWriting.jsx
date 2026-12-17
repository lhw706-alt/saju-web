// 로컬 미리보기 전용 (npm run dev — 빌드에는 안 들어감): '쓰고 있어요' 로딩 표시와 더 묻기 머리 줄을 한눈에 확인
import DarkPage from '../components/DarkPage.jsx';
import Writing from '../components/Writing.jsx';
import DosaFace from '../components/DosaFace.jsx';

export default function DevWriting() {
  return (
    <DarkPage dosa="cheondung">
      <h2 style={{ margin: '8px 0 14px' }}>결제 뒤 장 쓰는 중</h2>
      <Writing text="천둥도사가 이 장을 쓰고 있어요" />
      <h2 style={{ margin: '8px 0 14px' }}>풀이 책 장 쓰는 중</h2>
      <Writing text="2장을 쓰고 있어요" sub="한 장을 끝까지 다 쓴 뒤 한 번에 펼쳐 드려요. 1~2분쯤 걸려요." />
      <h2 style={{ margin: '8px 0 14px' }}>더 묻고 싶은 고민 — 물어본 뒤</h2>
      <section className="srep-sec askmore" style={{ '--ring': '#c9a45c' }}>
        <div className="askmore-head">
          <DosaFace id="cheondung" size="sm" busy />
          <div>
            <p className="askmore-eyebrow">더 묻고 싶은 고민</p>
            <h2>천둥도사에게 직접 물어보세요</h2>
          </div>
        </div>
        <p className="askmore-lead">풀이를 읽고도 남은 고민이 있다면 상황을 적어 주세요. 김서연님의 여덟 글자로 그 고민 하나에 답해 드려요.</p>
        <div className="askmore-form">
          <textarea rows={4} disabled defaultValue="3년 다닌 회사를 그만두고 디자인 공부를 다시 시작할까 고민 중이에요." />
          <button type="button" className="nm-rep-main askmore-go" disabled>
            답을 기다리고 있어요
          </button>
          <Writing text="천둥도사가 답을 적고 있어요" sub="여덟 글자와 적어 주신 상황을 함께 읽는 중이에요. 30초쯤 걸려요." lines={2} />
        </div>
      </section>
    </DarkPage>
  );
}
