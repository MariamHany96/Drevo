import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { AppProvider } from '@core/store/AppContext';
import { InstructorOnboardingFlow } from '@features/onboarding/InstructorOnboardingFlow';

const q = new URLSearchParams(location.search), log = (what: string) => () => { document.title = what; };
createRoot(document.getElementById('root')!).render(
  <AppProvider>
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-[#F6F7FA]">
      {q.get('name')
        ? <InstructorOnboardingFlow initialFullName={q.get('name')!} initialVerifiedPhone="+201012345678" initialStep={2} onComplete={log('completed')} onCancel={log('cancelled')} />
        : <InstructorOnboardingFlow onComplete={log('completed')} onCancel={log('cancelled')} />}
    </div>
  </AppProvider>,
);
