import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Compass, ExternalLink, Map, Pause, Play, Sparkles, Spade, WifiOff } from 'lucide-react';
import WorldAtlas from './WorldAtlas';
import NovaFace from '../components/NovaFace';
import { CreditsChip, LangToggle, SoundToggle, ThemeToggle } from '../components/HudControls';
import { sound } from '../audio';
import { addCredits, getState, isOffline, seeChapter, setState, useStore, visitRoom } from '../store';
import { dl, el, tr, useLang, useT } from '../i18n';
import { say } from '../nova';

const TOUR_SECONDS = 11;
const ease = [0.16, 1, 0.3, 1];

export default function DecadeVisit({ decade, onBack, onCasino, arrival = 'portal', leaving = false }) {
  const eventIndex = useStore(s => s.eventIndex);
  const ready = useStore(s => s.roomReady);
  const seen = useStore(s => s.seenChapters);
  const offline = useStore(isOffline);
  const lang = useLang();
  const t = useT();
  const [viewMode, setViewModeState] = useState('scene');
  const [touring, setTouring] = useState(false);
  const [showCard, setShowCard] = useState(true);
  const progress = useRef();
  const tourStart = useRef(null);
  const event = decade.events[eventIndex] || decade.events[0];
  const D = f => dl(decade, f, lang);
  const E = (f, i = eventIndex) => el(decade, i, f, lang);
  const setEventIndex = v => setState(s => ({ eventIndex: typeof v === 'function' ? v(s.eventIndex) : v }));
  const setViewMode = v => setViewModeState(prev => {
    const next = typeof v === 'function' ? v(prev) : v;
    setState({ roomLook: next === 'scene' });
    return next;
  });

  const changeEvent = i => {
    if (i < 0 || i >= decade.events.length) return;
    setEventIndex(i);
    sound.tick(1400);
  };

  // credits: +500 for a new room, +100 for each new chapter; Nova narrates each chapter
  useEffect(() => {
    if (!ready) return;
    const L = getState().lang;
    const firstVisit = visitRoom(decade.id, tr('rewardRoom', L));
    const key = `${decade.id}:${eventIndex}`;
    const t0 = setTimeout(() => {
      seeChapter(key, `${tr('rewardChapter', getState().lang)} · ${el(decade, eventIndex, 'year', 'en')}`);
      const l = getState().lang;
      const title = el(decade, eventIndex, 'title', l);
      const desc = el(decade, eventIndex, 'description', l);
      say(
        decade.future
          ? { fr: `Scénario imaginé : ${el(decade, eventIndex, 'title', 'fr')}. ${el(decade, eventIndex, 'description', 'fr')} Rien de cela n’est encore réel — qu’est-ce qu’il faudrait pour y arriver ?`, en: `Imagined scenario: ${decade.events[eventIndex].title}. ${decade.events[eventIndex].description} None of this is real yet — what would it take to get there?` }
          : `${decade.events[eventIndex].year}. ${title}. ${desc}`,
        { mood: decade.future ? 'think' : 'happy' },
      );
    }, firstVisit && eventIndex === 0 ? 3600 : 700);
    return () => clearTimeout(t0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, eventIndex, decade.id]);

  // arrival title card
  useEffect(() => {
    const t = setTimeout(() => setShowCard(false), arrival === 'portal' ? 3400 : 3800);
    return () => clearTimeout(t);
  }, [arrival]);

  // guided tour autoplay with a CSS-driven progress bar
  useEffect(() => {
    if (!touring) return;
    const bar = progress.current;
    if (bar) {
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(0)';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        bar.style.transition = `transform ${TOUR_SECONDS}s linear`;
        bar.style.transform = 'scaleX(1)';
      }));
    }
    if (tourStart.current == null) tourStart.current = eventIndex;
    const tm = setTimeout(() => {
      if (eventIndex < decade.events.length - 1) setEventIndex(i => i + 1);
      else {
        setTouring(false);
        if (tourStart.current === 0 && !getState().visitedRooms[`tour:${decade.id}`]) {
          setState(s => ({ visitedRooms: { ...s.visitedRooms, [`tour:${decade.id}`]: Date.now() } }));
          addCredits(300, tr('rewardTour', getState().lang));
        }
        tourStart.current = null;
      }
    }, TOUR_SECONDS * 1000);
    return () => clearTimeout(tm);
  }, [touring, eventIndex, decade.events.length]);

  // keyboard: [ ] or , . to change chapter, Escape to go back, T for tour, M for map
  useEffect(() => {
    const key = e => {
      if (e.target?.matches?.('input,textarea') || getState().casinoOpen || getState().quiz) return;
      if (e.key === ']' || e.key === '.') changeEvent(eventIndex + 1);
      if (e.key === '[' || e.key === ',') changeEvent(eventIndex - 1);
      if (e.key === 'Escape') onBack();
      if (e.key.toLowerCase() === 't') setTouring(v => !v);
      if (e.key.toLowerCase() === 'm') setViewMode(v => (v === 'map' ? 'scene' : 'map'));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventIndex, onBack]);

  const novaMessage = decade.future
    ? lang === 'fr'
      ? `Guide des scénarios : « ${E('title')} » n’a pas de lieu vérifié. Le repère sur la carte est illustratif.`
      : `Scenario guide: “${event.title}” has no verified site. The map pin is illustrative. What would need to happen to make it real?`
    : lang === 'fr'
      ? `Vous regardez ${E('title')} (${event.year}). ${E('description').split('. ')[0]}.`
      : `You’re looking at ${event.title} (${event.year}). ${event.description.split('. ')[0]}.`;

  return (
    <main className={`visit-page hud-only env-${decade.env} ${leaving ? 'is-leaving' : ''}`} style={{ '--accent': decade.color, '--accent2': decade.color2 }}>
      <div className="visit-world" aria-hidden={viewMode === 'map'}>
        <span className="view-reticle" />
      </div>

      {!ready && (
        <div className="visit-loader"><span className="loader-orb" /><small>{t('materialising')} {D('envName').toUpperCase()}</small></div>
      )}

      <AnimatePresence>
        {showCard && ready && (
          <motion.div className="arrival-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(10px)', transition: { duration: 0.9 } }}>
            <motion.span initial={{ opacity: 0, letterSpacing: '0.9em' }} animate={{ opacity: 1, letterSpacing: '0.38em' }} transition={{ duration: 1.4, ease }}>
              {t('room')} {decade.number} · {decade.years}
            </motion.span>
            <motion.h2 initial={{ opacity: 0, y: 30, filter: 'blur(14px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 1.3, delay: 0.25, ease }}>
              {D('envName')}
            </motion.h2>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.6, ease }}>
              {D('envTagline')}
            </motion.p>
            <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.6, delay: 0.4, ease }} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.header className="visit-header" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1.6, ease }}>
        <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> {t('backHall')}</button>
        <div className="visit-period">
          <b>{decade.years}</b>
          <span>{decade.future ? t('specFuture') : t('documented')}</span>
        </div>
        <div className="visit-tools">
          <CreditsChip onClick={onCasino} />
          <LangToggle />
          <ThemeToggle />
          <SoundToggle />
        </div>
      </motion.header>

      <section className="visit-layout">
        <motion.div className={`event-view ${viewMode === 'map' ? 'map-stage' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.8 }}>
          <AnimatePresence>
            {viewMode === 'map' && (
              <motion.div className="atlas-wrap" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.45, ease }}>
                <WorldAtlas decade={decade} eventIndex={eventIndex} onSelect={changeEvent} />
              </motion.div>
            )}
          </AnimatePresence>
          {viewMode === 'scene' && (
            <>
              <span className="view-label"><Compass size={13} /> {D('envName').toUpperCase()} <i>·</i> {decade.future ? t('imaginedRe') : t('curatedRe')}</span>
              <span className="view-controls">{t('dragLook')} <b>{lang === 'fr' ? 'Z Q S D' : 'W A S D'}</b> {t('toWalk')}</span>
            </>
          )}
          <div className="experience-switch" role="tablist" aria-label="Decade exploration view">
            <button role="tab" aria-selected={viewMode === 'scene'} className={viewMode === 'scene' ? 'is-current' : ''} onClick={() => setViewMode('scene')}><Compass size={13} /> {t('experience')}</button>
            <button role="tab" aria-selected={viewMode === 'map'} className={viewMode === 'map' ? 'is-current' : ''} onClick={() => setViewMode('map')}><Map size={13} /> {t('eventMap')}</button>
          </div>
        </motion.div>

        <motion.aside className="event-side" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 1.9, ease }}>
          <div className="event-heading">
            <span className="eyebrow">{t('room')} {decade.number} · {D('room')}</span>
            <h1>{D('title')}</h1>
            <p>{D('summary')}</p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={eventIndex} className="event-selected" initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.45, ease }}>
              <span className="selected-year">{event.year}</span>
              <span className="event-place">{E('place')}</span>
              <h2>{E('title')}</h2>
              <p>{E('description')}</p>
              {event.source && (offline
                ? <span className="source-offline"><WifiOff size={12} /> {t('sourceOffline')}</span>
                : <a href={event.source} target="_blank" rel="noreferrer">{t('source')} <ExternalLink size={13} /></a>)}
            </motion.div>
          </AnimatePresence>

          <div className="nova-guide-card">
            <button className="nova-avatar" onClick={() => say(novaMessage)} aria-label="Nova"><NovaFace size={56} /></button>
            <div>
              <span><Sparkles size={11} /> {t('fieldGuide')}</span>
              <AnimatePresence mode="wait">
                <motion.p key={eventIndex} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>{novaMessage}</motion.p>
              </AnimatePresence>
            </div>
          </div>

          <button className={`tour-button ${touring ? 'is-on' : ''}`} onClick={() => { sound.unlock(); setTouring(v => !v); }}>
            {touring ? <Pause size={13} /> : <Play size={13} />}
            {touring ? t('pauseTour') : t('startTour')} {!touring && !getState().visitedRooms[`tour:${decade.id}`] && <em className="tour-reward">+300</em>}
            <span className="tour-progress"><i ref={progress} style={{ transform: touring ? undefined : 'scaleX(0)' }} /></span>
          </button>

          <div className="event-list-label"><span>{t('chapters')}</span><span>{String(eventIndex + 1).padStart(2, '0')} / {String(decade.events.length).padStart(2, '0')}</span></div>
          <nav className="event-chapters">
            {decade.events.map((item, i) => (
              <button key={item.title} className={i === eventIndex ? 'is-current' : ''} onClick={() => changeEvent(i)}>
                <span>{item.year}</span><b>{E('title', i)}</b>{seen[`${decade.id}:${i}`] ? <Check size={13} className="chap-seen" /> : <em className="chap-reward">+100</em>}
              </button>
            ))}
          </nav>
          <div className={decade.future ? 'future-note' : 'history-note'}>
            <Sparkles size={14} />
            <span>{decade.future ? t('imaginedNote') : t('documentedNote')}</span>
          </div>
          <div className="chapter-nav">
            <button disabled={eventIndex === 0} onClick={() => changeEvent(eventIndex - 1)}><ArrowLeft size={15} /> {t('previous')}</button>
            <button disabled={eventIndex === decade.events.length - 1} onClick={() => changeEvent(eventIndex + 1)}>{t('next')} <ArrowRight size={15} /></button>
          </div>
        </motion.aside>
      </section>

      <motion.footer className="visit-footer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 2.1 }}>
        <span>HUMANITY · 2006—2046</span>
        <span>{t('roomKeys')}</span>
        <button onClick={onCasino}><Spade size={13} /> {t('playCasino')}</button>
        <button onClick={onBack}>{t('returnHall')} <ArrowRight size={14} /></button>
      </motion.footer>
    </main>
  );
}
