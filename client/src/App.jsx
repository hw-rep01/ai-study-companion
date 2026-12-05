import { useState } from 'react';
import Stepper from './components/Stepper.jsx';
import StageUpload from './components/StageUpload.jsx';
import StageProfessor from './components/StageProfessor.jsx';
import StageExam from './components/StageExam.jsx';
import StageCapsule from './components/StageCapsule.jsx';
import LangSwitcher from './components/LangSwitcher.jsx';
import { useI18n } from './lib/i18n.jsx';

export default function App() {
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [lecture, setLecture] = useState(null);
  const [progress, setProgress] = useState({ index: 0, items: {}, full: null });
  const [exam, setExam] = useState(null);
  const [grade, setGrade] = useState(null);

  const onLecture = (l) => {
    setLecture(l);
    setProgress({ index: 0, items: {}, full: null });
    setExam(null);
    setGrade(null);
  };

  const goto = (s) => {
    if (s === 1 || lecture) setStep(s);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky-header sticky top-0 z-20 bg-white/80 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <div className="min-w-0">
            <h1 className="truncate bg-gradient-to-l from-indigo-600 to-emerald-500 bg-clip-text text-lg font-extrabold text-transparent sm:text-xl">
              {t('appTitle')}
            </h1>
            <p className="hidden text-sm text-slate-500 sm:block">{t('appSubtitle')}</p>
          </div>
          <LangSwitcher />
        </div>
        <Stepper current={step} onSelect={goto} locked={!lecture} />
      </header>

      <main
        key={step}
        className="mx-auto w-full max-w-5xl animate-fade-up px-3 py-5 sm:px-4 sm:py-8"
      >
        {step === 1 && (
          <StageUpload lecture={lecture} onLecture={onLecture} onNext={() => setStep(2)} />
        )}
        {step === 2 && lecture && (
          <StageProfessor
            lecture={lecture}
            progress={progress}
            setProgress={setProgress}
            onNext={() => setStep(3)}
          />
        )}
        {step === 3 && lecture && (
          <StageExam
            lecture={lecture}
            exam={exam}
            setExam={setExam}
            grade={grade}
            setGrade={setGrade}
          />
        )}
        {step === 4 && lecture && <StageCapsule lecture={lecture} />}
      </main>
    </div>
  );
}