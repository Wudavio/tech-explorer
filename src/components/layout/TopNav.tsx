import React from 'react';
import {
  Award,
  Bitcoin,
  BookOpen,
  Boxes,
  FlaskConical,
  Moon,
  Network,
  Search,
  Sun,
} from 'lucide-react';
import type { UserProgress } from '../../types/protocol';
import type { K8sUserProgress } from '../../types/k8s';
import { ALL_PROTOCOLS } from '../../data/protocols';
import { BITCOIN_LESSONS } from '../../data/bitcoin/lessons';
import { ALL_K8S_TOPICS } from '../../data/topics';
import { K8S_LABS } from '../../data/labs/k8sLabs';

export type ActiveRoute =
  | { page: 'protocol'; protocolId: string }
  | { page: 'exam'; protocolId: string }
  | { page: 'bitcoin'; lessonId: number }
  | { page: 'k8s-topic'; topicId: string }
  | { page: 'k8s-labs'; labNum: number }
  | { page: 'k8s-exam'; topicId: string };

interface TopNavProps {
  route: ActiveRoute;
  progress: UserProgress;
  k8sProgress: K8sUserProgress;
  onNavigate: (next: ActiveRoute) => void;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  route,
  progress,
  k8sProgress,
  onNavigate,
  onToggleTheme,
  onOpenSearch,
}) => {
  const isK8sTrack =
    route.page === 'k8s-topic' || route.page === 'k8s-labs' || route.page === 'k8s-exam';

  const curProtoId =
    route.page === 'protocol' || route.page === 'exam' ? route.protocolId : 'http';
  const curK8sTopicId =
    route.page === 'k8s-topic' || route.page === 'k8s-exam'
      ? route.topicId
      : 'k8s-architecture';

  return (
    <header className="top-nav">
      <div className="nav-left">
        <button
          type="button"
          className="brand-btn"
          onClick={() =>
            onNavigate(
              isK8sTrack
                ? { page: 'k8s-topic', topicId: 'k8s-architecture' }
                : { page: 'protocol', protocolId: 'http' }
            )
          }
        >
          <span className="brand-mark">
            {isK8sTrack ? <Boxes size={17} /> : <Network size={17} />}
          </span>
          <span>Tech Explorer</span>
        </button>

        {/* Platform Switcher */}
        <div className="track-switcher" role="group" aria-label="學習平台切換">
          <button
            type="button"
            className={`track-btn ${!isK8sTrack ? 'active' : ''}`}
            onClick={() => onNavigate({ page: 'protocol', protocolId: curProtoId })}
          >
            <Network size={13} />
            <span>協定 &amp; BTC</span>
          </button>
          <button
            type="button"
            className={`track-btn ${isK8sTrack ? 'active' : ''}`}
            onClick={() => onNavigate({ page: 'k8s-topic', topicId: curK8sTopicId })}
          >
            <Boxes size={13} />
            <span>Kubernetes</span>
          </button>
        </div>

        {/* Sub-navigation per track */}
        {!isK8sTrack ? (
          <nav className="nav-tabs" aria-label="協定與比特幣導覽">
            <button
              type="button"
              className={`nav-tab ${route.page === 'protocol' ? 'active' : ''}`}
              onClick={() => onNavigate({ page: 'protocol', protocolId: curProtoId })}
            >
              <BookOpen size={15} />
              <span>網路協定 ({ALL_PROTOCOLS.length})</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${route.page === 'exam' ? 'active' : ''}`}
              onClick={() => onNavigate({ page: 'exam', protocolId: curProtoId })}
            >
              <Award size={15} />
              <span>練習考試</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${route.page === 'bitcoin' ? 'active' : ''}`}
              onClick={() =>
                onNavigate({
                  page: 'bitcoin',
                  lessonId: route.page === 'bitcoin' ? route.lessonId : 1,
                })
              }
            >
              <Bitcoin size={15} />
              <span>Bitcoin ({BITCOIN_LESSONS.length})</span>
            </button>
          </nav>
        ) : (
          <nav className="nav-tabs" aria-label="Kubernetes 導覽">
            <button
              type="button"
              className={`nav-tab ${route.page === 'k8s-topic' ? 'active' : ''}`}
              onClick={() => onNavigate({ page: 'k8s-topic', topicId: curK8sTopicId })}
            >
              <BookOpen size={15} />
              <span>架構課程 ({ALL_K8S_TOPICS.length})</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${route.page === 'k8s-labs' ? 'active' : ''}`}
              onClick={() =>
                onNavigate({
                  page: 'k8s-labs',
                  labNum: route.page === 'k8s-labs' ? route.labNum : 1,
                })
              }
            >
              <FlaskConical size={15} />
              <span>互動實驗室 ({K8S_LABS.length})</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${route.page === 'k8s-exam' ? 'active' : ''}`}
              onClick={() => onNavigate({ page: 'k8s-exam', topicId: curK8sTopicId })}
            >
              <Award size={15} />
              <span>練習考試</span>
            </button>
          </nav>
        )}
      </div>

      <div className="nav-right">
        <span className="progress-pill">
          {!isK8sTrack
            ? `進度 · ${progress.completedProtocols.length}/${ALL_PROTOCOLS.length} 協定 · ${progress.completedBitcoinLessons.length}/${BITCOIN_LESSONS.length} BTC`
            : `進度 · ${k8sProgress.completedTopics.length}/${ALL_K8S_TOPICS.length} 主題 · ${k8sProgress.completedLabs.length}/${K8S_LABS.length} 實驗`}
        </span>

        <button type="button" className="icon-btn" title="搜尋全部課程 (/)" onClick={onOpenSearch}>
          <Search size={14} />
        </button>

        <button
          type="button"
          className="icon-btn"
          title="切換深色/淺色模式 (T)"
          onClick={onToggleTheme}
        >
          {progress.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
};
