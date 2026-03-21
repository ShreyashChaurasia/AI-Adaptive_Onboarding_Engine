import React, { useState, useCallback, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import UploadPanel from './components/UploadPanel';
import ProcessingView from './components/ProcessingView';
import GapAnalysis from './components/GapAnalysis';
import PathwayTimeline from './components/PathwayTimeline';
import ReasoningPanel from './components/ReasoningPanel';
import { analyzeLearningPath, fetchCatalogSummary } from './api';

/**
 * Application views — matches the 5 sidebar navigation items.
 */
const VIEWS = {
  UPLOAD: 'upload',
  PROCESSING: 'processing',
  GAP_ANALYSIS: 'gap-analysis',
  PATHWAY: 'pathway',
  REASONING: 'reasoning',
};

export default function App() {
  const [currentView, setCurrentView] = useState(VIEWS.UPLOAD);
  const [completedViews, setCompletedViews] = useState([]);
  const [apiData, setApiData] = useState(null);
  const [error, setError] = useState(null);
  const [analysisStatus, setAnalysisStatus] = useState('idle');
  const [selectedModule, setSelectedModule] = useState(null);
  const [catalogSummary, setCatalogSummary] = useState(null);
  const [catalogError, setCatalogError] = useState(null);

  // Files selected by user
  const [resumeFile, setResumeFile] = useState(null);
  const [jdFile, setJdFile] = useState(null);

  useEffect(() => {
    let cancelled = false;

    fetchCatalogSummary()
      .then((summary) => {
        if (!cancelled) {
          setCatalogSummary(summary);
          setCatalogError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCatalogError(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const markComplete = useCallback((view) => {
    setCompletedViews((prev) => (prev.includes(view) ? prev : [...prev, view]));
  }, []);

  /**
   * Called after upload panel submits files.
   * Transitions to processing view, calls API, then advances through views.
   */
  const handleStartAnalysis = useCallback(async (resume, jd) => {
    setResumeFile(resume);
    setJdFile(jd);
    setApiData(null);
    setError(null);
    setAnalysisStatus('processing');
    setCompletedViews([VIEWS.UPLOAD]);
    setSelectedModule(null);
    setCurrentView(VIEWS.PROCESSING);

    try {
      const data = await analyzeLearningPath(resume, jd);
      setApiData(data);
      setAnalysisStatus('success');
    } catch (err) {
      console.error('Analysis failed:', err);
      setError(err.message);
      setAnalysisStatus('error');
      // Stay on processing view — it will show the error
    }
  }, []);

  /**
   * Processing view completed — move to gap analysis (or show error).
   */
  const handleProcessingComplete = useCallback(() => {
    if (analysisStatus !== 'success') return;
    markComplete(VIEWS.PROCESSING);
    setCurrentView(VIEWS.GAP_ANALYSIS);
  }, [analysisStatus, markComplete]);

  const handleViewGapAnalysis = useCallback(() => {
    setCurrentView(VIEWS.GAP_ANALYSIS);
  }, []);

  const handleViewPathway = useCallback(() => {
    markComplete(VIEWS.GAP_ANALYSIS);
    setCurrentView(VIEWS.PATHWAY);
  }, [markComplete]);

  const handleOpenReasoning = useCallback((moduleTrace) => {
    setSelectedModule(moduleTrace);
    markComplete(VIEWS.PATHWAY);
    setCurrentView(VIEWS.REASONING);
  }, [markComplete]);

  const handleBackToPathway = useCallback(() => {
    setCurrentView(VIEWS.PATHWAY);
  }, []);

  const handleRestart = useCallback(() => {
    setCurrentView(VIEWS.UPLOAD);
    setCompletedViews([]);
    setApiData(null);
    setError(null);
    setAnalysisStatus('idle');
    setSelectedModule(null);
    setResumeFile(null);
    setJdFile(null);
  }, []);

  const handleNavClick = useCallback((view) => {
    // Only allow navigation to completed views or the current step
    if (completedViews.includes(view) || view === currentView) {
      setCurrentView(view);
    }
  }, [completedViews, currentView]);

  // ------- Render the active view -------
  const renderView = () => {
    switch (currentView) {
      case VIEWS.UPLOAD:
        return (
          <UploadPanel
            onStartAnalysis={handleStartAnalysis}
            resumeFile={resumeFile}
            jdFile={jdFile}
            setResumeFile={setResumeFile}
            setJdFile={setJdFile}
            catalogSummary={catalogSummary}
            catalogError={catalogError}
          />
        );

      case VIEWS.PROCESSING:
        return (
          <ProcessingView
            onComplete={handleProcessingComplete}
            apiData={apiData}
            error={error}
            status={analysisStatus}
            resumeFileName={resumeFile?.name}
            jdFileName={jdFile?.name}
          />
        );

      case VIEWS.GAP_ANALYSIS:
        return (
          <GapAnalysis
            data={apiData}
            onViewPathway={handleViewPathway}
          />
        );

      case VIEWS.PATHWAY:
        return (
          <PathwayTimeline
            data={apiData}
            onOpenReasoning={handleOpenReasoning}
          />
        );

      case VIEWS.REASONING:
        return (
          <ReasoningPanel
            trace={selectedModule}
            data={apiData}
            onBack={handleBackToPathway}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        currentView={currentView}
        completedViews={completedViews}
        onNavigate={handleNavClick}
        onRestart={handleRestart}
      />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header
          candidateName={apiData?.candidate_name}
          roleTitle={apiData?.role_title}
          domain={apiData?.domain}
          currentView={currentView}
        />

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {renderView()}
        </main>
      </div>
    </div>
  );
}
