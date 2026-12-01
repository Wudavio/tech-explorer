import React, { useCallback, useEffect, useState } from 'react';
import { PROTOCOL_MAP } from './data/protocols';
import { K8S_TOPIC_MAP } from './data/topics';
import { useProgress } from './hooks/useProgress';
import { useK8sProgress } from './hooks/useK8sProgress';
import { TopNav, type ActiveRoute } from './components/layout/TopNav';
import { ProtocolWorkspace } from './components/workspace/ProtocolWorkspace';
import { ExamWorkspace } from './components/exam/ExamWorkspace';
import { BitcoinWorkspace } from './components/bitcoin/BitcoinWorkspace';
import { K8sTopicWorkspace } from './components/workspace/K8sTopicWorkspace';
import { K8sLabsWorkspace } from './components/labs/K8sLabsWorkspace';
import { K8sExamWorkspace } from './components/exam/K8sExamWorkspace';
import { ProtocolCatalogModal } from './components/modals/ProtocolCatalogModal';
import { K8sCatalogModal } from './components/modals/K8sCatalogModal';
import { SearchModal } from './components/modals/SearchModal';

function parseHashRoute(): ActiveRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const parts = hash.split('/').filter(Boolean);
  if (parts[0] === 'exam') {
    const pid = parts[1] && PROTOCOL_MAP[parts[1]] ? parts[1] : 'http';
    return { page: 'exam', protocolId: pid };
  }
  if (parts[0] === 'bitcoin') {
    const num = parseInt(parts[1] || '1', 10);
    return { page: 'bitcoin', lessonId: Number.isNaN(num) ? 1 : Math.min(18, Math.max(1, num)) };
  }
  if (parts[0] === 'k8s') {
    const tid = parts[1] && K8S_TOPIC_MAP[parts[1]] ? parts[1] : 'k8s-architecture';
    return { page: 'k8s-topic', topicId: tid };
  }
  if (parts[0] === 'k8s-labs') {
    const n = parseInt(parts[1] || '1', 10);
    return { page: 'k8s-labs', labNum: Number.isNaN(n) ? 1 : Math.min(10, Math.max(1, n)) };
  }
  if (parts[0] === 'k8s-exam') {
    const tid = parts[1] && K8S_TOPIC_MAP[parts[1]] ? parts[1] : 'k8s-architecture';
    return { page: 'k8s-exam', topicId: tid };
  }
  if (parts[0] === 'protocol' && parts[1] && PROTOCOL_MAP[parts[1]]) {
    return { page: 'protocol', protocolId: parts[1] };
  }
  return { page: 'protocol', protocolId: 'http' };
}

function toHash(route: ActiveRoute): string {
  if (route.page === 'exam') return `#/exam/${route.protocolId}`;
  if (route.page === 'bitcoin') return `#/bitcoin/${route.lessonId}`;
  if (route.page === 'k8s-topic') return `#/k8s/${route.topicId}`;
  if (route.page === 'k8s-labs') return `#/k8s-labs/${route.labNum}`;
  if (route.page === 'k8s-exam') return `#/k8s-exam/${route.topicId}`;
  return `#/protocol/${route.protocolId}`;
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<ActiveRoute>(parseHashRoute);
  const [protoCatalogOpen, setProtoCatalogOpen] = useState(false);
  const [k8sCatalogOpen, setK8sCatalogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const {
    progress,
    toggleTheme,
    markProtocolStep,
    saveExamDraft,
    recordExamAttempt,
    markBitcoinLessonComplete,
  } = useProgress();

  const {
    progress: k8sProgress,
    markTopicStep: markK8sTopicStep,
    markLabComplete: markK8sLabComplete,
    saveExamDraft: saveK8sExamDraft,
    recordExamAttempt: recordK8sExamAttempt,
  } = useK8sProgress();

  const navigate = useCallback((next: ActiveRoute) => {
    setRoute(next);
    window.location.hash = toHash(next);
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProtoCatalogOpen(false);
        setK8sCatalogOpen(false);
        setSearchOpen(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key.toLowerCase() === 't') {
        toggleTheme();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleTheme]);

  const activeProtocol =
    route.page === 'protocol'
      ? PROTOCOL_MAP[route.protocolId] ?? PROTOCOL_MAP.http
      : PROTOCOL_MAP.http;

  const activeK8sTopic =
    route.page === 'k8s-topic'
      ? K8S_TOPIC_MAP[route.topicId] ?? K8S_TOPIC_MAP['k8s-architecture']
      : K8S_TOPIC_MAP['k8s-architecture'];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopNav
        route={route}
        progress={progress}
        k8sProgress={k8sProgress}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <div style={{ flex: 1 }}>
        {route.page === 'protocol' && (
          <ProtocolWorkspace
            protocol={activeProtocol}
            progress={progress}
            onMarkStep={markProtocolStep}
            onOpenCatalog={() => setProtoCatalogOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onGoToExam={(protocolId) => navigate({ page: 'exam', protocolId })}
          />
        )}

        {route.page === 'exam' && (
          <ExamWorkspace
            initialProtocolId={route.protocolId}
            progress={progress}
            onSaveDraft={saveExamDraft}
            onRecordAttempt={recordExamAttempt}
            onSelectProtocol={(protocolId) => navigate({ page: 'exam', protocolId })}
            onBackToLesson={(protocolId) => navigate({ page: 'protocol', protocolId })}
          />
        )}

        {route.page === 'bitcoin' && (
          <BitcoinWorkspace
            lessonId={route.lessonId}
            progress={progress}
            onSelectLesson={(lessonId) => navigate({ page: 'bitcoin', lessonId })}
            onMarkComplete={markBitcoinLessonComplete}
          />
        )}

        {route.page === 'k8s-topic' && (
          <K8sTopicWorkspace
            topic={activeK8sTopic}
            progress={k8sProgress}
            onMarkStep={markK8sTopicStep}
            onOpenCatalog={() => setK8sCatalogOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onGoToExam={(topicId) => navigate({ page: 'k8s-exam', topicId })}
          />
        )}

        {route.page === 'k8s-labs' && (
          <K8sLabsWorkspace
            labNum={route.labNum}
            progress={k8sProgress}
            onSelectLab={(labNum) => navigate({ page: 'k8s-labs', labNum })}
            onMarkComplete={markK8sLabComplete}
          />
        )}

        {route.page === 'k8s-exam' && (
          <K8sExamWorkspace
            initialTopicId={route.topicId}
            progress={k8sProgress}
            onSaveDraft={saveK8sExamDraft}
            onRecordAttempt={recordK8sExamAttempt}
            onSelectTopic={(topicId) => navigate({ page: 'k8s-exam', topicId })}
            onBackToLesson={(topicId) => navigate({ page: 'k8s-topic', topicId })}
          />
        )}
      </div>

      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '16px 20px',
          fontSize: 12.5,
          color: 'var(--text-muted)',
          textAlign: 'center',
        }}
      >
        Tech Explorer · 39 網路協定 (120 情境) · 18 堂 Bitcoin 課程 · 24 K8s 主題 (10 實驗室 + 48 情境) · 全課程免費開放
      </footer>

      <ProtocolCatalogModal
        open={protoCatalogOpen}
        currentProtocolId={activeProtocol.id}
        progress={progress}
        onSelect={(protocolId) => navigate({ page: 'protocol', protocolId })}
        onClose={() => setProtoCatalogOpen(false)}
      />

      <K8sCatalogModal
        open={k8sCatalogOpen}
        currentTopicId={activeK8sTopic.id}
        progress={k8sProgress}
        onSelect={(topicId) => navigate({ page: 'k8s-topic', topicId })}
        onClose={() => setK8sCatalogOpen(false)}
      />

      <SearchModal
        open={searchOpen}
        onSelectProtocol={(protocolId) => navigate({ page: 'protocol', protocolId })}
        onSelectBitcoin={(lessonId) => navigate({ page: 'bitcoin', lessonId })}
        onSelectK8sTopic={(topicId) => navigate({ page: 'k8s-topic', topicId })}
        onSelectK8sLab={(labNum) => navigate({ page: 'k8s-labs', labNum })}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  );
};

export default App;
