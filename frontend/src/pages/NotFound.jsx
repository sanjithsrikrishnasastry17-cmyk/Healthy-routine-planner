import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { EmptyState } from '../components/ui/Feedback';

export default function NotFound({ inApp }) {
  useDocumentTitle('Page not found');
  const content = (
    <EmptyState icon={Compass} title="This page wandered off" message="The page you're looking for doesn't exist or has moved."
      action={<Link to={inApp ? '/app' : '/'} className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand transition hover:bg-brand-strong">{inApp ? 'Back to dashboard' : 'Back to home'}</Link>} />
  );
  return inApp ? <div className="mx-auto mt-10 max-w-lg">{content}</div> : <div className="grid min-h-screen place-items-center bg-bg p-6"><div className="w-full max-w-lg">{content}</div></div>;
}
