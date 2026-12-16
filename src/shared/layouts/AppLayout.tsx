'use client';
import type { ReactNode } from 'react';
import Header from '../components/Header';

type Props = {
  children: ReactNode;
};

const AppLayout = ({ children }: Props) => {
  return (
    <div className="flex flex-col">
      <Header />
      <main className="flex-1">{children}</main>
    </div>
  );
};

export default AppLayout;
