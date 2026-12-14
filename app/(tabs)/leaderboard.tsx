import RankingBoard from "@/components/ranking/RankingBoard";

// The Ranking tab (14 Dec 2026, the user: the Logbook's place on the tab
// bar): the Challenge's and the Daily Challenge's boards, as the modal from
// Home's card and the report shows them (components/ranking/
// RankingBoard.tsx). Its route is not /ranking, which that modal keeps.
export default function RankingTab() {
  return <RankingBoard tab />;
}
