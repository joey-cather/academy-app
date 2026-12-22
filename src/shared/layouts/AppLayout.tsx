'use client';

import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import HomeIntro from '../../features/home/components/HomeIntro';
import Header from '../components/Header';
import { runViewTransition } from '../lib/runViewTransition';

type Props = {
  children: ReactNode;
};

const AppLayout = ({ children }: Props) => {
  const pathname = usePathname();
  const [hasEntered, setHasEntered] = useState(false);
  const main = useRef<HTMLElement>(null);
  const showIntro = pathname === '/' && !hasEntered;

  useLayoutEffect(() => {
    if (!hasEntered) return;

    main.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [hasEntered]);

  function enterHome() {
    runViewTransition('unlock-home', () => setHasEntered(true));
  }

  return (
    <>
      {showIntro && <HomeIntro onEnter={enterHome} />}
      <div
        hidden={showIntro}
        className={showIntro ? undefined : 'flex flex-col'}
      >
        <Header />
        <main ref={main} tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </>
  );
};

export default AppLayout;
