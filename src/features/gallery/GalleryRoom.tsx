'use client';

import Image from 'next/image';
import Link from 'next/link';
import { preload } from 'react-dom';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { runViewTransition } from '@/src/shared/lib/runViewTransition';
import type { Artwork } from './exhibition';
import GalleryScene, { Avatar } from './GalleryScene';
import {
  artworkPositions,
  corridorWidth,
  doors,
  nearbyArtwork,
  positionStyle,
  roomSize,
} from './floorPlan';
import { useGalleryWalk, type Movement } from './useGalleryWalk';
import styles from './GalleryRoom.module.css';

const keys: Partial<Record<string, Movement>> = {
  ArrowUp: [0, -1],
  w: [0, -1],
  ArrowDown: [0, 1],
  s: [0, 1],
  ArrowLeft: [-1, 0],
  a: [-1, 0],
  ArrowRight: [1, 0],
  d: [1, 0],
};

const pad = [
  { name: '위로 이동', direction: 'up', vector: [0, -1] },
  { name: '왼쪽으로 이동', direction: 'left', vector: [-1, 0] },
  { name: '아래로 이동', direction: 'down', vector: [0, 1] },
  { name: '오른쪽으로 이동', direction: 'right', vector: [1, 0] },
] as const;

function ArtworkImage({
  artwork,
  decorative = false,
  eager = false,
  transition = false,
}: {
  artwork: Artwork;
  decorative?: boolean;
  eager?: boolean;
  transition?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  // Next Image reassigns src when its error handler changes.
  const handleError = useCallback(() => setFailed(true), []);
  if (failed) {
    return decorative ? null : (
      <p className={styles.imageUnavailable}>이미지를 불러오지 못했어요.</p>
    );
  }

  return (
    <Image
      src={artwork.image}
      alt={decorative ? '' : artwork.title}
      fill
      unoptimized
      loading={eager ? 'eager' : 'lazy'}
      onError={handleError}
      className={styles.image}
      data-artwork-transition={transition || undefined}
    />
  );
}

const mobilePortrait = '(pointer: coarse) and (orientation: portrait)';

export default function GalleryRoom({ exitHref = '/' }: { exitHref?: string }) {
  const { getLocation, location, direction, walking, press, release, stop } =
    useGalleryWalk();
  const [active, setActive] = useState<Artwork | null>(null);
  const [chat, setChat] = useState(false);
  const [messages, setMessages] = useState<Record<string, string[]>>({});
  const [draft, setDraft] = useState('');
  const [inCall, setInCall] = useState(false);
  const [microphone, setMicrophone] = useState(false);
  const [camera, setCamera] = useState(false);
  const room = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const changingArtwork = useRef(false);
  const transcript = useRef<HTMLDivElement>(null);
  const { exhibition, position } = location;
  const nearby = nearbyArtwork(location);
  const sceneWidth = exhibition ? roomSize.width : corridorWidth;
  const scale = sceneWidth / roomSize.width;
  const exhibits = exhibition ? artworkPositions(exhibition) : [];
  const approaching = exhibition
    ? undefined
    : doors.find(
        ({ x, north }) =>
          Math.abs(x - position.x) <= 130 &&
          (north ? position.y <= 320 : position.y > 320)
      )?.exhibition;

  useEffect(() => {
    if (!approaching) return;
    approaching.artworks.forEach(({ image }) =>
      preload(image, { as: 'image' })
    );
  }, [approaching]);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (active && element && !element.open) element.showModal();
    if (!active && element?.open) element.close();
  }, [active]);

  useEffect(() => {
    const log = transcript.current;
    if (chat && log) log.scrollTop = log.scrollHeight;
  }, [chat, messages]);

  const followPlayer = useCallback(() => {
    const scroller = viewport.current;
    const stage = room.current;
    if (!scroller || !stage || !scroller.clientWidth) return;
    const current = getLocation();
    const width = current.exhibition ? roomSize.width : corridorWidth;
    const x = (current.position.x / width) * stage.clientWidth;
    const left = Math.round(
      Math.max(
        0,
        Math.min(
          x - scroller.clientWidth / 2,
          scroller.scrollWidth - scroller.clientWidth
        )
      )
    );
    if (scroller.scrollLeft !== left) scroller.scrollLeft = left;
  }, [getLocation]);

  useEffect(() => {
    const scroller = viewport.current;
    if (!scroller || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(followPlayer);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [followPlayer]);

  useLayoutEffect(() => {
    followPlayer();
  }, [followPlayer, position.x, exhibition]);

  useEffect(() => {
    const portrait = window.matchMedia(mobilePortrait);
    function handleRotation() {
      stop();
      if (portrait.matches) setActive(null);
    }
    portrait.addEventListener('change', handleRotation);
    return () => portrait.removeEventListener('change', handleRotation);
  }, [stop]);

  const visit = useCallback(
    (artwork: Artwork) => {
      if (changingArtwork.current || dialog.current?.open) return;

      changingArtwork.current = true;
      stop();
      runViewTransition('gallery-artwork', () => {
        changingArtwork.current = false;
        if (!dialog.current || window.matchMedia(mobilePortrait).matches)
          return;

        setDraft('');
        setChat(false);
        setInCall(false);
        setMicrophone(false);
        setCamera(false);
        setActive(artwork);
      });
    },
    [stop]
  );

  function dismissArtwork() {
    if (changingArtwork.current) return;

    if (chat) {
      setActive(null);
      return;
    }

    changingArtwork.current = true;
    runViewTransition('gallery-artwork', () => {
      changingArtwork.current = false;
      setActive(null);
    });
  }

  useEffect(() => {
    const portrait = window.matchMedia(mobilePortrait);

    function keyDown(event: KeyboardEvent) {
      if (
        active ||
        changingArtwork.current ||
        portrait.matches ||
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [role="textbox"]'))
      )
        return;

      const key = event.key.toLowerCase();
      if (key === 'enter' || key === 'e') {
        if (
          event.repeat ||
          (key === 'enter' &&
            target instanceof Element &&
            target.closest('button, a, summary'))
        )
          return;
        const artwork = nearbyArtwork(getLocation());
        if (artwork) {
          event.preventDefault();
          visit(artwork);
        }
        return;
      }

      const direction = keys[event.key] ?? keys[key];
      if (!direction) return;
      event.preventDefault();
      press(`key:${key}`, direction);
    }

    function keyUp(event: KeyboardEvent) {
      release(`key:${event.key.toLowerCase()}`);
    }

    function visibilityChange() {
      if (document.hidden) stop();
    }

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', visibilityChange);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', visibilityChange);
    };
  }, [active, getLocation, press, release, stop, visit]);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || !draft.trim()) return;

    const message = draft.trim();
    setMessages((current) => ({
      ...current,
      [active.id]: [...(current[active.id] ?? []), message],
    }));
    setDraft('');
  }

  return (
    <div className={styles.gallery}>
      <Link href={exitHref} replace className={styles.exit}>
        ← 나가기
      </Link>
      <div className={styles.rotateNotice}>
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="7" y="5" width="17" height="30" rx="4" />
          <path d="M13 29h5M31 12a10 10 0 0 1 10 10m-5-3 5 4 4-5" />
          <path d="M30 31h8a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4" />
        </svg>
        <p>휴대폰을 가로로 돌려주세요</p>
      </div>
      <div className={styles.scene}>
        <div ref={viewport} className={styles.viewport}>
          <div
            ref={room}
            className={styles.room}
            style={{
              width: `${100 * scale}%`,
              minWidth: 650 * scale,
              aspectRatio: `${sceneWidth} / ${roomSize.height}`,
            }}
            role="group"
            aria-label="전시장. 방향키로 이동하고 작품 가까이에서 Enter로 감상"
          >
            <GalleryScene width={sceneWidth} exhibition={exhibition} />
            {exhibits.map(({ artwork, x }) => (
              <div
                key={artwork.id}
                className={styles.frame}
                style={positionStyle({ x, y: 47 })}
                data-nearby={nearby?.id === artwork.id}
              >
                <span className={styles.frameImage}>
                  <ArtworkImage
                    artwork={artwork}
                    decorative
                    eager
                    transition={!active && nearby?.id === artwork.id}
                  />
                </span>
                <span className={styles.frameTitle}>{artwork.title}</span>
              </div>
            ))}
            {exhibition ? (
              <span
                className={styles.roomSign}
                style={positionStyle({ x: sceneWidth / 2, y: 445 })}
              >
                ↓ 복도
              </span>
            ) : (
              doors.map(({ exhibition: room, x, north }) => (
                <span
                  key={room.id}
                  className={styles.roomSign}
                  style={positionStyle({ x, y: north ? 193 : 433 }, sceneWidth)}
                >
                  {north ? '↑' : '↓'} {room.name}
                </span>
              ))
            )}
            {exhibits.map(({ artwork, x }, index) => (
              <span
                key={artwork.id}
                className={styles.visitor}
                style={positionStyle({
                  x: x + (index % 2 === 0 ? 60 : -60),
                  y: 204 + (index % 2) * 24,
                })}
                aria-hidden="true"
              >
                <Avatar color={artwork.visitorColor} direction="north" />
                <span className={styles.name}>{artwork.visitor}</span>
              </span>
            ))}
            <span
              className={styles.player}
              style={positionStyle(position, sceneWidth)}
              aria-hidden="true"
            >
              <Avatar color="#7b4b8e" direction={direction} walking={walking} />
              <span className={styles.name}>나</span>
            </span>
          </div>
        </div>
        <div
          key={exhibition?.id ?? 'corridor'}
          className={styles.sceneFade}
          aria-hidden="true"
        />
      </div>

      <div className={styles.roomActions}>
        <div className={styles.pad} role="group" aria-label="이동 방향 패드">
          {pad.map(({ name, direction, vector }) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              data-direction={direction}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                press(`pointer:${event.pointerId}`, vector);
              }}
              onPointerUp={(event) => release(`pointer:${event.pointerId}`)}
              onPointerCancel={(event) => release(`pointer:${event.pointerId}`)}
              onLostPointerCapture={(event) =>
                release(`pointer:${event.pointerId}`)
              }
              onClick={(event) => {
                if (event.detail !== 0) return;
                press('pad:button', vector);
                release('pad:button');
              }}
              onContextMenu={(event) => event.preventDefault()}
            >
              <svg
                viewBox="0 0 16 16"
                width="16"
                height="16"
                aria-hidden="true"
              >
                <path fill="currentColor" d="M8 3 14 11H2Z" />
              </svg>
            </button>
          ))}
        </div>
        <div className={styles.roomHint}>
          <div className={styles.roomStatus}>
            <p role="status" className={styles.roomName}>
              {exhibition?.name ?? '공용 복도'}
            </p>
            <p className={styles.hint}>
              {nearby
                ? `${nearby.title} · Enter로 감상`
                : exhibition
                  ? '아래쪽 문으로 걸어가면 복도로 돌아가요.'
                  : '작가 이름이 붙은 문으로 걸어가면 전시실에 들어가요.'}
            </p>
          </div>
          <button
            type="button"
            disabled={!nearby}
            onClick={() => {
              if (nearby) visit(nearby);
            }}
            className={styles.primary}
          >
            작품 보기
          </button>
        </div>
      </div>

      {exhibition && (
        <ul aria-label="전시 작품" className={styles.artLinks}>
          {exhibits.map(({ artwork }) => (
            <li key={artwork.id} className={styles.artLink}>
              <span className={styles.artThumb}>
                <ArtworkImage artwork={artwork} decorative />
              </span>
              <span className={styles.artLinkLabel}>
                <strong>{artwork.title}</strong>
                <small>{artwork.year}</small>
              </span>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="gallery-artwork-title"
        onClose={(event) => {
          if (!event.currentTarget.open) setActive(null);
        }}
        onCancel={(event) => {
          event.preventDefault();
          dismissArtwork();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dismissArtwork();
        }}
      >
        {active && (
          <div className={styles.dialogBody}>
            <header className={styles.dialogHeader}>
              <div>
                <h2 id="gallery-artwork-title">{active.title}</h2>
                <p>
                  {active.artist} · {active.year}
                </p>
              </div>
              <button
                type="button"
                className={styles.secondary}
                onClick={dismissArtwork}
              >
                닫기
              </button>
            </header>

            {chat ? (
              <section className={styles.conversation} aria-label="작품 대화방">
                <div className={styles.conversationHeader}>
                  <div>
                    <h3>작품 대화방</h3>
                    <p>가상 관람객 {active.visitor}와 함께하는 체험이에요.</p>
                  </div>
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => setChat(false)}
                  >
                    작품 보기
                  </button>
                </div>

                <div
                  ref={transcript}
                  role="log"
                  aria-label="대화 내용"
                  className={styles.log}
                >
                  <p className={styles.bubble}>
                    <strong>{active.visitor}</strong>
                    {active.comment}
                  </p>
                  {messages[active.id]?.map((message, index) => (
                    <p key={index} className={`${styles.bubble} ${styles.own}`}>
                      <strong>나</strong>
                      {message}
                    </p>
                  ))}
                </div>

                <form onSubmit={send} className={styles.composer}>
                  <input
                    aria-label="감상 메시지"
                    value={draft}
                    maxLength={300}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="어떤 부분이 눈에 들어왔나요?"
                  />
                  <button
                    type="submit"
                    className={styles.primary}
                    disabled={!draft.trim()}
                  >
                    보내기
                  </button>
                </form>

                {inCall ? (
                  <section aria-label="음성·영상 체험" className={styles.call}>
                    <p>미리보기 · 마이크와 카메라는 사용하지 않아요.</p>
                    <div>
                      <button
                        type="button"
                        className={styles.secondary}
                        aria-pressed={microphone}
                        onClick={() => setMicrophone(!microphone)}
                      >
                        마이크 {microphone ? '켜짐' : '꺼짐'}
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        aria-pressed={camera}
                        onClick={() => setCamera(!camera)}
                      >
                        카메라 {camera ? '켜짐' : '꺼짐'}
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() => setInCall(false)}
                      >
                        나가기
                      </button>
                    </div>
                  </section>
                ) : (
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => {
                      setMicrophone(false);
                      setCamera(false);
                      setInCall(true);
                    }}
                  >
                    음성·영상 입장 체험
                  </button>
                )}
              </section>
            ) : (
              <section className={styles.artwork} aria-label="작품 감상">
                <figure className={styles.artworkImage}>
                  <ArtworkImage
                    key={active.id}
                    artwork={active}
                    eager
                    transition
                  />
                </figure>
                <p>{active.description}</p>
                <footer className={styles.artworkActions}>
                  <a href={active.source} target="_blank" rel="noreferrer">
                    이미지 출처
                  </a>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => setChat(true)}
                  >
                    작품 대화방 입장
                  </button>
                </footer>
              </section>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
