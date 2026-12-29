import type { Metadata } from 'next';
import { PreviewCall } from '@/components/app/preview-call';

export const metadata: Metadata = { title: 'Call preview · Interview Coach' };

export default function PreviewPage() {
  return <PreviewCall />;
}
