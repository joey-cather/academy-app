'use client';

import { usePathname } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';
import HomeIntro from '../../features/home/components/HomeIntro';
import Header from '../components/Header';

type Props = {
  children: ReactNode;
};

const AppLayout = ({ children }: Props) => {
  const pathname = usePathname();
  const [hasEntered, setHasEntered] = useState(false);
  const main = useRef<HTMLElement>(null);
  const showIntro = pathname === '/' && !hasEntered;

  function enterHome() {
    setHasEntered(true);
    requestAnimationFrame(() => main.current?.focus());
  }

  return (
    <>
      {showIntro && <HomeIntro onEnter={enterHome} />}
      <div hidden={showIntro} className={showIntro ? undefined : 'flex flex-col'}>
        <Header />
        <main ref={main} tabIndex={-1} className="flex-1">
          {children}
        </main>
      </div>
    </>
  );
};

export default AppLayout;
