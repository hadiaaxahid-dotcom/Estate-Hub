'use client';

import dynamic from 'next/dynamic';

const EstateHubApp = dynamic(() => import('../SpaClient'), { ssr: false });

export default function Page() {
  return <EstateHubApp />;
}
