import { useState } from 'react'
import Sidebar from './components/Sidebar'
import UploadPanel from './components/UploadPanel'
import ProcessingView from './components/ProcessingView'
import GapAnalysis from './components/GapAnalysis'
import PathwayTimeline from './components/PathwayTimeline'
import ReasoningPanel from './components/ReasoningPanel'
import { analyzeDocuments } from './api'

const STEPS = ['upload', 'processing', 'gap-analysis', 'pathway', 'reasoning']

export default function App() {
  const [currentStep, setCurrentStep] = useState('upload')
  const [analysisData, setAnalysisData] = useState(null)
  const [error, setError] = useState(null)
  const [processingStages, setProcessingStages] = useState([])

  const handleAnalyze = async (resumeFile, jdText, jdFile) => {
    setError(null)
    setCurrentStep('processing')

    // Simulate processing stages
    const stages = [
      { label: 'Parsing Resume & JD', detail: 'LLM extraction in progress...', status: 'active' },
      { label: 'Skill Normalisation', detail: 'O*NET taxonomy mapping...', status: 'waiting' },
      { label: 'Semantic Gap Detection', detail: 'Cosine similarity analysis...', status: 'waiting' },
      { label: 'Adaptive Path Planning', detail: 'Graph-based topological sort...', status: 'waiting' },
      { label: 'Results Compilation', detail: 'Generating analysis report...', status: 'waiting' },
    ]
    setProcessingStages([...stages])

    // Animate stages progressively
    const advanceStage = (index) => {
      stages[index].status = 'done'
      if (index + 1 < stages.length) stages[index + 1].status = 'active'
      setProcessingStages([...stages])
    }

    try {
      // Start the API call and progressively update stages
      const stageTimers = [1200, 2400, 3600, 4800]
      stageTimers.forEach((delay, idx) => {
        setTimeout(() => advanceStage(idx), delay)
      })

      const data = await analyzeDocuments(resumeFile, jdText, jdFile)

      // Complete all stages
      stages.forEach(s => s.status = 'done')
      setProcessingStages([...stages])

      setAnalysisData(data)
      setTimeout(() => setCurrentStep('gap-analysis'), 600)
    } catch (err) {
      setError(err.message || 'Analysis failed. Make sure Ollama is running with llama3.')
      setCurrentStep('upload')
    }
  }

  const navigateTo = (step) => {
    // Only allow navigation to steps we have data for
    if (step === 'upload') {
      setCurrentStep('upload')
    } else if (analysisData && STEPS.includes(step)) {
      setCurrentStep(step)
    }
  }

  const renderView = () => {
    switch (currentStep) {
      case 'upload':
        return <UploadPanel onAnalyze={handleAnalyze} error={error} />
      case 'processing':
        return <ProcessingView stages={processingStages} />
      case 'gap-analysis':
        return <GapAnalysis data={analysisData} />
      case 'pathway':
        return <PathwayTimeline data={analysisData} />
      case 'reasoning':
        return <ReasoningPanel data={analysisData} />
      default:
        return <UploadPanel onAnalyze={handleAnalyze} error={error} />
    }
  }

  return (
    <div className="app-layout">
      <Sidebar
        currentStep={currentStep}
        hasData={!!analysisData}
        onNavigate={navigateTo}
      />
      <main className="app-main">
        {renderView()}
      </main>
    </div>
  )
}
