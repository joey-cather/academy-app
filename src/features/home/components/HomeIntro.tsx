import Image from 'next/image';
import styles from './HomeIntro.module.css';

export default function HomeIntro({ onEnter }: { onEnter: () => void }) {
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
        <h1 id="intro-title">학원 관리 시스템</h1>
        <p>강좌와 강사 정보를 확인하고, 대시보드에서 수강 내역을 관리하세요.</p>
        <button type="button" onClick={onEnter}>
          메인으로 이동
        </button>
      </div>
      <div className={styles.splash} aria-hidden="true">
        <Image src="/intro-logo.png" alt="" width={76} height={71} />
      </div>
    </main>
  );
}
