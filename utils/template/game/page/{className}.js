import PageDescription from "@/components/baseComponents/head/pageDescription/PageDescription";
import defaultPage from "@/constants/page-description";
import GameScreen from "@/components/game/gameScreen/GameScreen";
import <%= ClassName %>Wrapper from "@/components/<%= className %>Wrapper/<%= ClassName %>Wrapper";

export default function Home() {
  return (
    <>
      <PageDescription {...defaultPage} />
      <GameScreen hideCounters={true}>
        <<%= ClassName %>Wrapper />
      </GameScreen>
    </>
  );
}

export async function getStaticProps() {
  return {
    props: {},
  };
}
