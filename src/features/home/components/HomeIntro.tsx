import Image from 'next/image';
import IntroUnlock from './IntroUnlock';
import { useIntroLock } from './useIntroLock';
import styles from './HomeIntro.module.css';

export default function HomeIntro({ onEnter }: { onEnter: () => void }) {
  const { attempt, locked, notice, pending, time } = useIntroLock(onEnter);

  return (
    <main className={styles.intro} aria-labelledby="intro-title">
      <div className={styles.content}>
        <div className={styles.logo} aria-hidden="true">
          <Image
            className={styles.glow}
            src="/intro-glow.png"
            alt=""
            width={201}
            height={201}
          />
          <div className={styles.logoTile} />
          <Image
            className={styles.logoMark}
            src="/intro-logo.png"
            alt=""
            width={76}
            height={71}
            preload
          />
        </div>
        <div className={styles.heading}>
          <h1 id="intro-title">학원 관리 시스템</h1>
          <p>계속하려면 PIN 또는 패턴으로 잠금을 해제하세요.</p>
        </div>
        <IntroUnlock disabled={locked || pending} onAttempt={attempt}>
          {notice && <p role="status">{notice}</p>}
          {locked && <output aria-label="남은 잠금 시간">{time}</output>}
          <details className={styles.demo}>
            <summary>체험용 암호 보기</summary>
            <p>PIN 123456 · 패턴 1 → 2 → 5 → 8</p>
          </details>
        </IntroUnlock>
      </div>
      <div className={styles.splash} aria-hidden="true">
        <Image src="/intro-logo.png" alt="" width={76} height={71} />
      </div>
    </main>
  );
}
