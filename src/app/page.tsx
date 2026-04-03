import { Suspense } from 'react';
import PageContent from './PageContent';
import { Loader2 } from 'lucide-react';

export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center bg-white dark:bg-gray-950">
        <Loader2 className="animate-spin text-blue-500" size={48} />
      </div>
    }>
      <PageContent />
    </Suspense>
  );
}
