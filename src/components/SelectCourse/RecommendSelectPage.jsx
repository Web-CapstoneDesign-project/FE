// 오늘 추천 문제 선택 화면
import React from "react";
import SelectPage from "./selectPage";

export default function RecommendSelectPage(props) {
  return (
    <div className="recommend-page">
      <SelectPage {...props} isRecommend />
    </div>
  );
}
