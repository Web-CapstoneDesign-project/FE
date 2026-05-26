import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "./pages/Home/HomePage";
import LandingPage from "./pages/SelectCourse/LandingPage";
import RecommendSelectPage from './pages/SelectCourse/RecommendSelectPage';
import ProblemPage from './pages/Problem/ProblemPage';
import ResultsPage from './pages/Problem/ResultsPage';
import ContinueStudyPage from './pages/ContinueStudy/ContinueStudyPage';
import DashBoard from './components/layout/DashBoard/DashBoard';
import LoginPage from './pages/Login/LoginPage';
import SignInPage from './pages/SignIn/SignInPage';
import WelcomePage from './pages/Welcome/WelcomePage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import MyPage from './pages/MyPage/MyPage';
import Achievment from "./components/MyPage/Achievement";
import SummaryContent from "./components/MyPage/SummaryContent";
import StudyAnal from "./components/MyPage/StudyAnal/StudyAnal";
import ReviewNote from "./components/MyPage/ReviewNote/ReviewNote";
import Settings from "./components/MyPage/Settings";
import JobRecommendation from "./components/MyPage/JobRecommendation/JobRecommendation";
import ProblemGenerate from "./components/MyPage/ProblemGenerate/ProblemGenerate";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashBoard />}>
          <Route index element={<WelcomePage />} />
          <Route path="/select-course" element={<LandingPage />} />
          <Route path="/select-recommend" element={<RecommendSelectPage />} />
          <Route path="auth">
            <Route path="login" element={<LoginPage />} />
            <Route path="signIn" element={<SignInPage />} />
          </Route>
          <Route path="/home" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/problem" element={<ProtectedRoute><ProblemPage /></ProtectedRoute>} />
          <Route path="/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
          <Route path="/continue-study" element={<ProtectedRoute><ContinueStudyPage /></ProtectedRoute>} />
          {/*마이페이지 중첩 라우팅 */}
          <Route path="/mypage" element={<ProtectedRoute><MyPage/></ProtectedRoute>}>
            <Route index element={<SummaryContent/>}/>
            <Route path="study-anal" element={<StudyAnal/>}/>
            <Route path="wrong-note" element={<ReviewNote/>}/>
            <Route path="achievement" element={<Achievment/>}/>
            <Route path="settings" element={<Settings/>}/>
            <Route path="job-recommendation" element={<JobRecommendation/>}/>
            <Route path="generate-problems" element={<ProblemGenerate/>}/>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;