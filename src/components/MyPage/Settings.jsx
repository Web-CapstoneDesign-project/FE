import React, { useEffect, useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import {
  getMyProfile,
  getMySettings,
  updateMyProfile,
  updateMySettings,
} from '../../services/userProfile';
import "../../styles/mypage.scss";

const CURRENT_USER_KEY = "studyapp_current_user";
const CONTINUED_USER_KEY = "continueStudy";
const WRONG_PROBLEMS_KEY = "wrongProblems";
const STUDY_HISTORY_KEY = "studyHistory";
const BE_STUDY_HISTORY_KEY = "be_study_history";

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveCurrentUser(user) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  localStorage.setItem('currentUser', JSON.stringify(user));
}

const Settings = () => {
  const { theme, toggleTheme, setThemeMode } = useTheme();

  const [user, setUser] = useState({ id: null, name: "", email: "" });
  const [prefs, setPrefs] = useState({ notify: true, autosave: true });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const profile = await getMyProfile();
        const settings = await getMySettings();

        if (!mounted) return;

        setUser({
          id: profile.id ?? null,
          name: profile.name || "",
          email: profile.email || "",
        });
        saveCurrentUser(profile);

        setPrefs({
          notify: !!settings.notificationEnabled,
          autosave: !!settings.autoSaveEnabled,
        });

        if (typeof settings.darkModeEnabled === 'boolean') {
          setThemeMode(settings.darkModeEnabled ? 'dark' : 'light');
        }
      } catch {
        const cur = safeParse(CURRENT_USER_KEY, null);
        if (mounted && cur) {
          setUser({
            id: cur.id ?? null,
            name: cur.name || "",
            email: cur.email || "",
          });
        }

        const s = safeParse("appSettings", null);
        if (mounted && s) {
          setPrefs({ notify: !!s.notify, autosave: !!s.autosave });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, [setThemeMode]);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", email: "" });

  const handleEditProfile = () => {
    setForm({
      name: user.name || "",
      email: user.email || "",
    });
    setShowModal(true);
  };

  const submitProfile = async () => {
    if (!form.name) return alert("이름을 입력하세요.");

    try {
      const updatedProfile = await updateMyProfile({ name: form.name });
      setUser({
        id: updatedProfile.id ?? user.id,
        name: updatedProfile.name ?? form.name,
        email: updatedProfile.email ?? user.email,
      });
      saveCurrentUser(updatedProfile);
    } catch (e) {
      console.error("프로필 업데이트 오류:", e);
      alert("프로필 업데이트에 오류가 발생했습니다.");
      return;
    }

    try {
      window.dispatchEvent(new CustomEvent("user-updated"));
      window.dispatchEvent(new CustomEvent("nicknameChanged"));
    } catch {
      // ignore
    }

    setShowModal(false);
  };

  const togglePref = (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    localStorage.setItem("appSettings", JSON.stringify(next));

    updateMySettings({
      notificationEnabled: !!next.notify,
      autoSaveEnabled: !!next.autosave,
      darkModeEnabled: theme === 'dark',
    }).catch((e) => {
      console.error('설정 업데이트 실패:', e);
    });
  };

  const handleToggleDark = () => {
    toggleTheme();

    updateMySettings({
      notificationEnabled: !!prefs.notify,
      autoSaveEnabled: !!prefs.autosave,
      darkModeEnabled: theme !== 'dark',
    }).catch((e) => {
      console.error('다크모드 설정 업데이트 실패:', e);
    });
  };

  return (
    <div className="settings-root">
      <h3>설정</h3>
      {loading && <p>설정 정보를 불러오는 중..</p>}

      {/* 프로필 카드 */}
      <section className="settings-section profile-section">
        <div className="profile-card">
          <div className="profile-avatar">
            {user.name ? user.name.charAt(0) : "U"}
          </div>
          <div className="profile-info">
            <div className="profile-name">{user.name || "이름 없음"}</div>
            <div className="profile-email">{user.email || "이메일 없음"}</div>
          </div>
          <div className="profile-actions">
            <button className="btn ghost" onClick={handleEditProfile}>
              프로필 설정
            </button>
          </div>
        </div>
      </section>

      {/* 학습 설정 */}
      <section className="settings-section">
        <h4>학습 설정</h4>

        <div className="settings-row">
          <div>
            <div className="settings-label">알림 설정</div>
            <div className="settings-desc">학습 리마인더 알림을 받습니다</div>
          </div>
          <button
            className={`toggle-switch ${prefs.notify ? "on" : ""}`}
            onClick={() => togglePref("notify")}
          >
            <span />
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">자동 저장</div>
            <div className="settings-desc">학습 진도 자동으로 저장합니다</div>
          </div>
          <button
            className={`toggle-switch ${prefs.autosave ? "on" : ""}`}
            onClick={() => togglePref("autosave")}
          >
            <span />
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">다크 모드</div>
            <div className="settings-desc">어두운 테마를 사용합니다</div>
          </div>
          <button
            className={`toggle-switch ${theme === "dark" ? "on" : ""}`}
            onClick={handleToggleDark}
          >
            <span />
          </button>
        </div>
      </section>

      {/* 프로필 설정 모달 */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h3>프로필 설정</h3>
            <div className="modal-row">
              <label>닉네임</label>
              <input
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="modal-row">
              <label>이메일</label>
              <input
                value={form.email}
                readOnly
              />
            </div>
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setShowModal(false)}>
                취소
              </button>
              <button className="btn primary" onClick={submitProfile}>
                설정 완료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 데이터 관리 */}
      <section className="settings-section">
        <h4>데이터 관리</h4>

        <div className="settings-row">
          <div>
            <div className="settings-label">학습 데이터 내보내기</div>
            <div className="settings-desc">
              학습 기록을 JSON 파일로 다운로드
            </div>
          </div>
          <button
            className="btn ghost"
            onClick={() => alert("다운로드 (데모)")}
          >
            내보내기
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">캐시 데이터 초기화</div>
            <div className="settings-desc">임시 저장된 데이터를 초기화합니다</div>
          </div>
          <button
            className="btn ghost"
            onClick={() => {
              try {
                localStorage.removeItem("appCache");
                localStorage.removeItem("tempData");
                alert("캐시 데이터가 초기화되었습니다.");
              } catch (e) {
                console.error(e);
                alert("초기화 중 오류가 발생했습니다");
              }
            }}
          >
            초기화
          </button>
        </div>

        <div className="danger-row">
          <button
            className="btn"
            style={{
              background: "#fff",
              color: "#ef4444",
              border: "1px solid rgba(239, 68, 68, 0.12)",
            }}
            onClick={() => {
              if (confirm("모든 학습 기록을 초기화하시겠습니까?")) {
                localStorage.removeItem(CONTINUED_USER_KEY);
                localStorage.removeItem(WRONG_PROBLEMS_KEY);
                localStorage.removeItem(STUDY_HISTORY_KEY);
                localStorage.removeItem(BE_STUDY_HISTORY_KEY);
                alert("초기화되었습니다");
              }
            }}
          >
            모든 학습 기록 초기화
          </button>
        </div>
      </section>
    </div>
  );
};

export default Settings;
