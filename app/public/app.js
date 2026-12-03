// Dutch матеріали: UI controller. Static tab shells live in index.html; this file fills them
// and keeps user input (form text, card index, practice question, open rules) across re-renders.
import * as api from './api.js';
import { offlineStore, flushOutbox, getStore as getOfflineStore } from './offline-store.js';
import {
  replayClass, makeSprout, makeGrowingPot, makeFlame, showInputResult, snapshotTiles, playTileMoves, waveTiles,
  celebrateWhenShown, turnOver, isTurning, renderOdometer, placeNavPill, isMotionReduced, countUpNumbers, stopCountUp,
  dropPetals,
} from './motion.js';
import { drawAchievementIcon } from './achievement-icons.js';
import {
  buildHomeNumbers,
  buildHomeWeek,
  formatHomeDate,
  formatStreakChip,
  greetingForHour,
  localIsoDate,
  pickNextAchievement,
  pickNextStep,
  countWordRounds,
  buildSetProgress,
  formatSetProgressLabel,
  buildWordDetailView,
  buildWordEditPatch,
  findNavigationSection,
  choosePetalCount,
  pickLoadingPhrase,
  chooseStreakRollStart,
  isFsrsMode,
  fsrsKindForMode,
  fsrsModeForKind,
  practiceSnapshotKey,
  spareSnapshotKey,
  readUsableSpareWords,
  formatPracticeKindLine,
  buildResumeView,
  computeLearnNewPercent,
  formatExerciseTitle,
  formatLearnNewLine,
  formatLearnNewPill,
  isLearnNewDone,
  formatLearnPhrasesLine,
  formatLearnReviewLine,
  formatLearnStrugglingLine,
  isExerciseTab,
  formatRoundNextLabel,
  buildRoundRepeatButton,
  buildFsrsDoneScreen,
  WORD_CATEGORIES,
  foldSearchText,
  buildDictionaryEntry,
  matchesDictionaryFilter,
  buildWordChips,
  formatSuggestionLine,
  buildSuggestionWordBody,
  formatAddedWords,
  buildNewWordBody,
  formatWordTotal,
  PRIORITY_TAG_CHOICES,
  advanceDrillQueue,
  buildAlsoOrderLines,
  formatWrongFormsLine,
  buildWordOrderCheckView,
  chooseFirstPileFocus,
  formatExpectedFormLabel,
  chooseFocusAfterPlace,
  chooseFocusAfterReturn,
  createWordOrderState,
  formatImportResult,
  formatSentenceStats,
  formatWordOrderProgress,
  formatWordOrderSummary,
  buildRulesQuery,
  formatRuleFilterSummary,
  shouldApplyFetch,
  formatStructureLine,
  parseStoredRules,
  placeTile,
  readAnswerTiles,
  returnTile,
  roleColourClass,
  ruleLabel,
  skipSentenceInSet,
  WORD_ORDER_RULES,
  advanceWindowedQueue,
  answerKey,
  formatRoundProgress,
  formatRuleQuizProgress,
  formatRuleQuizResult,
  formatRuleQuizRuleStats,
  formatRuleQuizSelection,
  splitRuleQuizSentence,
  formatRoundStart,
  buildRoundSummaryView,
  planNextRound,
  ROUND_DIRECTIONS,
  splitIntoRounds,
  TAB_TITLES,
  TAB_SUBTITLES,
  buildGoalView,
  buildWeekSlides,
  buildCalendarGrid,
  buildActivityTiles,
  buildChartView,
  buildOverviewTiles,
  buildStreakTiles,
  formatActivityRange,
  formatHardestWord,
  shuffle,
  buildDeckLine,
  buildCustomDrillEnd,
  buildRoundDrillButtons,
  formatCustomDrillProgress,
  FORM_DECKS,
  FORM_DRILL_PLACEHOLDER,
  buildFormDrillEnd,
  buildFormDrillWords,
  formatFormDeckCount,
  formatFormDrillProgress,
  formatFormQuestion,
  formatFormRoundStart,
  gradeFormAnswer,
  revealFormAnswer,
  planCustomDrill,
  planDeckSets,
  formatDeckSetNextButton,
  formatDeckSetTitle,
  checkAnswer,
  esc,
  formatDutchWithArticle,
  formatStrugglingDrillButton,
  gradeReverseTranslationAnswer,
  gradeTranslationAnswer,
  normalise,
  renderRuleBody,
  revealReverseTranslationAnswer,
  revealTranslationAnswer,
  clearSelected,
  filterCatalog,
  listCatalogChapters,
  formatDeckWordCount,
  formatDeckWordLabel,
  formatDifficultyLabel,
  formatLastPracticed,
  formatSelectedCount,
  selectVisible,
  sortCatalog,
  toggleSelected,
  buildOfflineSet,
  buildSetWordIds,
  buildGradePostBody,
  restorePracticeSnapshot,
  formatOfflineBanner,
  formatDroppedNotice,
  formatUnsentLogoutText,
  buildLocalRoundSummary,
  buildAnswerLetterDiff,
  findBasketAt,
  pluralize,
  groupAchievements,
  achievementProgressPercent,
  formatAchievementProgress,
  formatAchievementLeft,
  findNewUnlocks,
  markUnlockedSeen,
  formatAchievementToast,
  formatKnownCheckChip,
  toggleKnownCheckChoice,
  buildKnownCheckPayload,
  buildKnownCheckResult,
  parseChapterInput,
  pickTheme,
  DEFAULT_THEME,
} from './logic.js';

const TABS = ['home', 'learn', 'profile', 'table', 'cards', 'practice', 'decks', 'rules', 'phrases', 'word-order', 'rule-quiz',
  'texts', 'stats', 'week', 'achievements', 'known-check', 'settings'];
const ALL_KEYS = ['words', 'topics', 'rules', 'patterns', 'phrases', 'texts'];
// SSE collection name -> state keys to refetch.
const KEYS_FOR = {
  words: ['words', 'topics'],
  mistakes: ['patterns', 'rules'],
  rules: ['rules'],
  phrases: ['phrases'],
  texts: ['texts'],
};
const LOADERS = {
  words: api.listWords,
  topics: api.listTopics,
  rules: api.listRules,
  patterns: api.listPatterns,
  phrases: api.listPhrases,
  texts: api.listTexts,
};
// Short status labels of the words table badges.
const STATUS_LABEL = { new: 'нове', learning: 'вчу', learned: 'знаю' };
const GRADE_LABEL = { again: 'Знову', hard: 'Важко', good: 'Добре' };

// Practice session ({ sessionId, calendarDate }): kept in sessionStorage so a reload resumes the same day's session.
const PRACTICE_SESSION_KEY = 'practice-session-id';
// The set size when the server did not say.
const DEFAULT_SET_SIZE = 10;
const OFFLINE_WRITE_NOTICE = "Немає зв'язку — зміни не збережено";
const OFFLINE_PRACTICE_MESSAGE = "Немає зв'язку. Практика продовжиться, щойно з'явиться інтернет";
// Statuses of the FSRS practice in which a visit to the practice tab fetches a new batch.
const FSRS_LOAD_STATUSES = ['idle', 'failed', 'unconfigured', 'offline'];
// Shown when the queue ran out and the batch, asked again, brought the next set.
const QUEUE_REFILLED_MESSAGE = 'Набір завершено — далі наступний набір.';

const $ = id => document.getElementById(id);

const state = { words: [], topics: [], rules: [], patterns: [], phrases: [], texts: [], loaded: false };

const ui = {
  // Вправи з правил. status: setup | loading | question | summary. selectedRuleIds: null = every rule.
  ruleQuiz: {
    status: 'setup', overview: null, selectedRuleIds: null, exercises: [], index: 0, current: null, results: [],
    error: '', isAnswering: false,
  },
  tab: 'home',
  // Вчити and Головна: the Важкі слова count, and the daily practices' counts ({ introducedToday, reviewOwed,
  // phraseSetLeft, setSize, goodShare }), null while unknown. A failed read keeps the last known value.
  // Головна also reads the streak (days), the calendar days of two weeks and the words still being learned (learning).
  // Each is null while unknown.
  home: { strugglingCount: null, practiceCounts: null, streak: null, calendarDays: null, learning: null },
  learnScrollY: 0,                   // where Вчити was scrolled when an exercise opened; ✕ goes back there
  // Medals (Досягнення tab): status loading | ready | failed; data is the last answer of GET /api/achievements.
  achievements: { status: 'loading', data: null },
  isShuffleOn: true,                 // shuffle mode: batches and returning words come in random order
  // Statistics page: the chosen period, its activity and the vocabulary counts, and the bar tapped in the chart.
  stats: { period: 'week', status: 'idle', activity: null, overview: null, selectedBarKey: null },
  goal: null,                        // the daily goal { goal, today: { date, answers } }; null when unknown (offline)
  // Що я вже знаю: status idle | loading | ready | saving | failed; words: the batch; known: ids marked «знаю»;
  // result: the text after «Готово» (null before it).
  knownCheck: { status: 'idle', words: [], known: [], result: null, message: '' },
  chapter: null,                     // Поточна глава (Профіль); null when unknown
  // Тиждень у підсумку: period current | previous; status idle | loading | ready | failed; slides and the one shown.
  week: { period: 'current', status: 'idle', slides: [], index: 0 },
  // Календар занять: view = buildCalendarGrid of the last load (null when it failed); selected = the day tapped.
  // animated: the cells have popped in during this visit.
  calendar: { view: null, selected: null, animated: false },
  armed: null,                       // { kind: 'phrase', id }: the phrase row waiting for a second click on delete
  table: { q: '', filter: 'all', category: '', sheetWordId: null },   // filter: a chip; sheetWordId: the open word sheet
  suggest: { items: [] },            // Часті слова, яких бракує: the suggestions on screen
  // Cards: 'words' shows today's practice batch without grades; 'phrases' grades like the practice does.
  cards: {
    mode: 'words',
    front: 'nl',                     // language on the front side: nl | uk
    flipped: false,                  // words: the back side is showing
    // words.index is the card on screen; past the last card the batch is finished.
    words: { status: 'idle', deck: [], index: 0 },
    // queue: phrases of the round on screen; direction: that round (uk_nl shows the Ukrainian first, nl_uk the Dutch);
    // waiting: phrases of each round not started yet; lastAnsweredId: the phrase answered last in this round.
    // answered: keys (answerKey) of the first grades posted; tally counts first grades by grade.
    // pendingGradePosts: grade posts still in flight; the next batch request waits for them.
    // calendarDate: the Amsterdam day the batch was loaded for. revealed / grade / repeat / message describe the card.
    phrases: {
      status: 'idle',
      sessionId: '',
      calendarDate: '',
      direction: 'uk_nl',
      queue: [],
      waiting: { uk_nl: [], nl_uk: [] },
      lastAnsweredId: null,
      answered: new Set(),
      pendingGradePosts: new Set(),
      tally: { again: 0, hard: 0, good: 0 },
      revealed: false,
      grade: null,
      repeat: false,
      message: '',
    },
  },
  practice: {
    mode: 'fsrs', current: null, lastWordId: null, feedback: null, score: { correct: 0, total: 0 },
    // Article practice: the words put into each basket (right answers) in this visit.
    baskets: { de: 0, het: 0 },
  },
  // FSRS translation practice. status: idle | loading | ready | done | unconfigured | failed.
  // direction: the round on screen (uk_nl, then nl_uk). queue: the words of that round still to answer (reviews, then
  // new words; again/hard words go to the end). waiting: the words of each round not started yet (19.6).
  // answered: keys (answerKey) of the first answers posted; tally counts first answers by grade.
  // pendingGradePosts: answer posts still in flight; the next batch request waits for them.
  fsrs: {
    status: 'idle',
    sessionId: '',
    // kind: the set on screen, 'new' (Нові слова) or 'review' (Запам'ятовування). loadToken: the newest batch load.
    kind: 'new',
    loadToken: null,
    // counts: { introducedToday, reviewOwed } of the batch on screen, shown under the mode select.
    counts: null,
    direction: 'uk_nl',
    queue: [],
    waiting: { uk_nl: [], nl_uk: [] },
    lastAnsweredId: null,
    answered: new Set(),
    pendingGradePosts: new Set(),
    tally: { again: 0, hard: 0, good: 0 },
    introducedCount: 0,
    // Offline: calendarDate: the day the set was loaded for; setWords: the words of the set on screen (batch order);
    // setWordIds: their ids (sent as set_word_ids); hardWordIds: words answered again or hard in this session;
    // isOfflineSet: the set was built on the phone (or restored from a snapshot); setOpenedAt: when the phone opened it;
    // setSize: the size of a full set.
    calendarDate: '',
    setWords: [],
    setWordIds: [],
    hardWordIds: new Set(),
    isOfflineSet: false,
    setOpenedAt: null,
    setSize: DEFAULT_SET_SIZE,
    current: null,                   // { word, direction, checked, grade, repeat, schedule, canOverride, post }
    feedback: null,
    dueTomorrow: null,
    strugglingCount: null,           // words the struggling drill would ask, read when the summary shows
  },
  // Custom drill (mode 'custom', or 'struggling' while its list loads). One object per run, see createCustomDrill.
  // Only its answers are posted, to the drill log for the statistics; nothing is graded.
  custom: createCustomDrill('idle'),
  rules: { q: '', open: new Set() },  // open rule keys; kept across re-renders
};
// Порядок слів. status: idle (not loaded yet) | ready (an exercise is on screen) | done (summary) | empty (no sentences
// under the chosen rules) | norules (no rule chosen; no set is asked for).
// rules: the chosen rule names (kept in localStorage); ruleCounts: rule_counts of the last set, null before the first.
// sentences: the set on screen; index: its sentence on screen; exercise: createWordOrderState of that sentence;
// checked: the server's answer for it once «Перевірити» is done; results: is_correct of each answered sentence
// (skipped sentences are not in it); checking: the «Перевірити» request is in flight (only this locks the exercise);
// busy: the list tool in flight ('generate' | 'import' | 'delete' | ''); loadingMore: «Ще 10» is in flight;
// list: every stored sentence, newest first. loaded: the set has been fetched at least once (live changes refetch only then).
const wordOrder = {
  loaded: false, status: 'idle', canGenerate: false, sentences: [], index: 0, exercise: null,
  checked: null, isRetry: false, results: [], checking: false, busy: '', loadingMore: false, list: [],
  rules: [...WORD_ORDER_RULES], ruleCounts: null,
};
const WORD_ORDER_RULES_KEY = 'wordOrderRules';
const wordOrderRuleItems = new Map();   // rule name -> { input, count } of the dropdown
let wordOrderRulesTimer = 0;
let memorySession = null;          // { sessionId, calendarDate } used when sessionStorage is blocked

// ---------- helpers ----------

let noticeTimer = 0;
function notice(text) {
  const el = $('notice');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

function isArmed(kind, id) {
  return !!ui.armed && ui.armed.kind === kind && ui.armed.id === id;
}

const errs = w => w.error_count || 0;

// Refetch the given state keys; re-render the active tab only if something actually changed.
// The loading screen stays at least until the tulips have grown (1.4 s from the start), and never longer than 10 s.
const SPLASH_SHORTEST_MS = 1400;
const SPLASH_LONGEST_MS = 10000;
function hideSplash() {
  const splash = $('splash');
  if (!splash || splash.classList.contains('splash--gone')) return;
  const wait = Math.max(0, SPLASH_SHORTEST_MS - performance.now());
  setTimeout(() => {
    splash.classList.add('splash--gone');
    setTimeout(() => splash.remove(), 400);
  }, wait);
}

async function refresh(keys) {
  let changed = false;
  await Promise.all(keys.map(async key => {
    const next = await LOADERS[key]();
    if (JSON.stringify(next) !== JSON.stringify(state[key])) {
      state[key] = next;
      changed = true;
    }
  }));
  if (changed || !state.loaded) {
    state.loaded = true;
    render();
  }
  renderOfflineBanner();
}

// Run a write, then refetch the affected collections. Errors go to the notice line.
async function act(fn, keys = []) {
  try {
    const result = await fn();
    if (keys.length) await refresh(keys);
    return result;
  } catch (error) {
    notice(error.offline ? OFFLINE_WRITE_NOTICE : error.message || 'Помилка');
  }
}

// A grade post stays in its pending set until it settles, so the next batch request can wait for it.
function trackPendingPost(pendingPosts, post) {
  const settle = () => pendingPosts.delete(post);
  pendingPosts.add(post);
  post.then(settle, settle);
}

// The row delete mark: the same line icon as everywhere else, not a "×" character.
const CLOSE_ICON_PATH = 'M6 6l12 12M18 6L6 18';
const CLOSE_ICON = `<svg class="garden-icon garden-icon--sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${CLOSE_ICON_PATH}"/></svg>`;

const ADD_ICON_PATH = 'M12 5v14M5 12h14';

// A line icon built with DOM calls, for code that never writes HTML strings.
function createLineIcon(pathData) {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('class', 'garden-icon garden-icon--sm');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(svgNamespace, 'path');
  path.setAttribute('d', pathData);
  svg.append(path);
  return svg;
}

function createCloseIcon() {
  return createLineIcon(CLOSE_ICON_PATH);
}

// "i" buttons: aria-expanded says whether the text block named by aria-controls is open.
function setHintOpen(button, isOpen) {
  button.setAttribute('aria-expanded', String(isOpen));
  $(button.getAttribute('aria-controls')).hidden = !isOpen;
}

// ---------- tabs ----------

const RENDER = {
  home: renderHome,
  learn: renderLearn,
  profile: () => {},                 // the goal and the chapter are drawn when their reads arrive
  achievements: renderAchievementsPage,
  table: renderTable,
  cards: renderCards,
  practice: renderPractice,
  decks: renderDecks,
  rules: renderRules,
  phrases: renderPhrases,
  'word-order': renderWordOrderLive,
  'rule-quiz': renderRuleQuiz,
  texts: renderTexts,
  stats: renderStats,
  'known-check': renderKnownCheck,
  week: () => {},                    // drawn by renderWeek when the tab is shown, not on every render
  settings: renderSettings,
};

function render() {
  if (state.loaded) RENDER[ui.tab]();
}

// The bottom bar's sections, in their order, for the side a new page slides in from.
const NAVIGATION_ORDER = ['home', 'dictionary', 'learn', 'progress', 'profile'];

function showTab(name) {
  const previousTab = ui.tab;
  const previousSection = findNavigationSection(previousTab);
  const nextTab = TABS.includes(name) ? name : 'home';
  // Leaving Вчити remembers where it was scrolled: ✕ on an exercise comes back to that place.
  if (previousTab === 'learn' && nextTab !== 'learn') ui.learnScrollY = window.scrollY;
  // An exercise entered from anywhere but Вчити (Головна's Далі card, a deck) has no Вчити scroll to return to: ✕ lands at the top.
  if (isExerciseTab(nextTab) && previousTab !== 'learn' && !isExerciseTab(previousTab)) ui.learnScrollY = 0;
  ui.tab = nextTab;
  ui.armed = null;                   // switching tabs disarms the phrase delete
  try { localStorage.setItem('tab', ui.tab); } catch { /* storage unavailable */ }
  for (const t of TABS) $(`tab-${t}`).hidden = t !== ui.tab;
  const section = findNavigationSection(ui.tab);
  for (const item of document.querySelectorAll('#bottom-nav [data-nav]')) {
    if (item.dataset.nav === section) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  // The section tabs of Словник and Прогрес mark the page on screen.
  for (const link of document.querySelectorAll('.section-tabs [data-tab]')) {
    if (link.dataset.tab === ui.tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  placeNavPill($('bottom-nav'), $('bottom-nav-pill'));
  if (previousTab && previousTab !== ui.tab) {
    replayClass(document.querySelector(`#bottom-nav [data-nav="${section}"] .garden-icon`), 'hop');
    const step = NAVIGATION_ORDER.indexOf(section) - NAVIGATION_ORDER.indexOf(previousSection);
    const page = $(`tab-${ui.tab}`);
    page.style.setProperty('--enter-x', step > 0 ? '28px' : step < 0 ? '-28px' : '0px');
    page.style.setProperty('--enter-y', step ? '0px' : '10px');
    replayClass(page, 'tab-enter');
  }
  // Головна has its own gold header with the greeting.
  $('top-header').hidden = ui.tab === 'home';
  // The focused practice hides the header; any other tab shows it again.
  if (ui.tab !== 'practice') document.body.classList.remove('is-practice-focused');
  renderExerciseBar();
  $('page-title').textContent = TAB_TITLES[ui.tab];
  $('page-subtitle').textContent = TAB_SUBTITLES[ui.tab];
  document.title = `${TAB_TITLES[ui.tab]} · Dutch матеріали`;
  window.scrollTo(0, 0);
  if (ui.tab === 'practice') {
    // An idle custom drill (none running, or one that was left) never shows here: the daily practice does.
    if (ui.custom.status === 'idle' && isCustomPracticeMode()) ui.practice.mode = fsrsModeForKind(ui.fsrs.kind);
    ensureFsrsSession();
  }
  if (ui.tab === 'home') { loadGoal(); loadHome(); }
  if (ui.tab === 'learn') { loadHomeStrugglingCount(); loadHomePracticeCounts(); loadDeckList(); }
  if (ui.tab === 'profile') { loadGoal(); loadChapter(); }
  if (ui.tab === 'known-check') loadKnownCheck();
  if (ui.tab === 'cards') ensureCardsBatch();
  if (ui.tab === 'stats') { loadStats(); loadCalendar(); }
  if (ui.tab === 'week') loadWeek();
  else stopWeekTimer();
  // The medals are read on Головна (unlock toasts, the next medal) and on Досягнення (the page itself).
  if (['home', 'achievements'].includes(ui.tab)) loadAchievements();
  if (ui.tab === 'decks') loadDeckList();
  if (ui.tab === 'word-order') refreshWordOrderIfNeeded();
  if (ui.tab === 'rule-quiz') loadRuleQuizOverview();
  render();
}

// options: { preventScroll } for a focus that must not move the page (✕ restores Вчити's scroll itself).
function focusTabHeading(options) {
  if (ui.tab === 'home') $('home-greeting').focus(options);
  else if (isExerciseTab(ui.tab)) $('exercise-title').focus(options);
  else $('page-title').focus(options);
}

// ---------- exercise screens (§5) ----------

// The exercise tabs hide the bottom bar and the gold header (body.is-exercise); the ✕ bar names the exercise.
function renderExerciseBar() {
  document.body.classList.toggle('is-exercise', isExerciseTab(ui.tab));
  $('exercise-title').textContent = formatExerciseTitle(ui.tab, ui.practice.mode);
}

// ✕ on an exercise: back to Вчити, at the scroll position it had.
function closeExercise() {
  const scrollY = ui.learnScrollY;
  showTab('learn');
  // The heading takes focus without a jump, then the page goes back to where Вчити was.
  focusTabHeading({ preventScroll: true });
  window.scrollTo(0, scrollY);
}

// ---------- Налаштування ----------

// The chosen colour theme. theme.js already put the saved one on <html> before the page drew; init checks it here.
let currentTheme = DEFAULT_THEME;

// The theme radios in Налаштування are the list of themes.
function readThemeNames() {
  return [...document.querySelectorAll('#tab-settings input[name="theme"]')].map(input => input.value);
}

// Puts the theme on <html> and gives the browser bar the theme's main colour.
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  const primary = getComputedStyle(document.documentElement).getPropertyValue('--garden-primary').trim();
  if (primary) document.querySelector('meta[name="theme-color"]').setAttribute('content', primary);
}

function renderSettings() {
  for (const input of document.querySelectorAll('#tab-settings input[name="theme"]')) input.checked = input.value === currentTheme;
}

// A theme applies at once and is kept on this device.
function handleThemeChange(event) {
  if (event.target.name !== 'theme') return;
  try { localStorage.setItem('theme', event.target.value); } catch { /* storage unavailable: this visit only */ }
  applyTheme(event.target.value);
}

// ---------- Головна ----------

// The Важкі слова count: read each time Вчити opens; unknown (null) until it arrives or when it fails.
async function loadHomeStrugglingCount() {
  try {
    const listing = await api.getStrugglingWords();
    ui.home.strugglingCount = listing.count;
  } catch {
    // A failed read keeps the count on screen; it is read again the next time the page opens.
  }
  renderPracticeCounts();
}

// The counts of the daily practices (Нові слова, Запам'ятовування) and the phrases' set, read each time Вчити opens;
// null when unknown. Головна may use them too.
async function loadHomePracticeCounts() {
  try {
    const stats = await api.getPracticeStats();
    ui.home.practiceCounts = {
      introducedToday: stats.introduced_today,
      reviewOwed: stats.review_owed,
      phraseSetLeft: stats.phrases?.set_phrases_left,
      setSize: stats.set_size,
      goodShare: stats.good_share_7_days,
    };
  } catch {
    // A failed read keeps the last known counts: a stale number beats a blank card.
  }
  renderPracticeCounts();
}

function renderPracticeCounts() {
  if (ui.tab === 'learn') renderLearn();
  if (ui.tab === 'home') renderHome();
}

// Everything Головна reads, each time it opens or the data is synced: the counts of the practice, the Важкі слова
// count, the streak, the week and the numbers. The medal card is read by showTab with the other medal pages.
function loadHome() {
  loadHomeStrugglingCount();
  loadHomePracticeCounts();
  loadHomeOverview();
}

// A read that failed (Promise.allSettled) gives null.
function settledValue(result) {
  return result.status === 'fulfilled' ? result.value : null;
}

// Головна's loader token: a reply to an older load does not overwrite a newer one (the pattern of loadAchievements).
let homeOverviewRequest = 0;

// The streak from the week's activity, the two weeks of the calendar, and the words being learned (Статистика).
async function loadHomeOverview() {
  const request = ++homeOverviewRequest;
  const [activity, calendar, stats] = await Promise.allSettled([api.getActivity('week'), api.getCalendar(14), api.getStats()]);
  if (request !== homeOverviewRequest) return;
  const overview = settledValue(stats);
  ui.home.streak = settledValue(activity)?.streak?.current ?? null;
  ui.home.calendarDays = settledValue(calendar)?.days ?? null;
  ui.home.learning = overview?.words?.learning ?? null;
  if (ui.tab === 'home') renderHome();
}

// Головна: the greeting, the Далі card, the goal, the week, the numbers and the next medal. Unknown numbers show «—».
function renderHome() {
  const now = new Date();
  $('home-greeting').textContent = greetingForHour(now.getHours());
  $('home-date').textContent = formatHomeDate(now);
  renderHomeStreak();
  renderHomeNext();
  renderHomeGoal();
  renderHomeWeek(now);
  renderHomeNumbers();
  renderHomeAchievement();
}

function renderHomeStreak() {
  const chip = formatStreakChip(ui.home.streak);
  $('home-streak').hidden = !chip;
  $('home-streak-text').textContent = chip;
}

// The Далі card: the subtitle under the greeting, the main suggestion and the small «або …» link.
function renderHomeNext() {
  const counts = ui.home.practiceCounts;
  const step = pickNextStep({
    reviewOwed: counts?.reviewOwed,
    introducedToday: counts?.introducedToday,
    strugglingCount: ui.home.strugglingCount,
    setSize: counts?.setSize,
  });
  $('home-subtitle').textContent = step.subtitle;
  $('home-next-title').textContent = step.main.title;
  $('home-next-line').textContent = step.main.line;
  $('home-next-button').dataset.next = step.main.id;
  const second = $('home-next-second');
  second.hidden = !step.second;
  if (step.second) {
    second.textContent = step.second.label;
    second.dataset.next = step.second.id;
  }
}

// «Почати» and the «або …» link open the exercise as Вчити's cards and tiles do.
function handleHomeNextClick(event) {
  const button = event.target.closest('button[data-next]');
  if (!button) return;
  const id = button.dataset.next;
  if (id === 'review') openFsrsPractice('review');
  else if (id === 'new') openFsrsPractice('fsrs');
  else if (id === 'struggling') handleHomeStrugglingTile();
  else if (id === 'article') openArticlePractice();
  else if (id === 'learn') {
    showTab('learn');
    focusTabHeading();
  }
}

// The week strip: seven cells, Monday first, shaded by the answers of each day; the line about last week.
function renderHomeWeek(now) {
  const week = buildHomeWeek({ days: ui.home.calendarDays, todayIso: localIsoDate(now) });
  $('home-week-grid').innerHTML = week.cells.map(cell => `<li class="home-week__day${cell.isToday ? ' home-week__day--today' : ''}">
      <span class="home-week__cell home-week__cell--l${cell.level}${cell.isFuture ? ' home-week__cell--future' : ''}" role="img"
        aria-label="${esc(cell.label)}"></span>
      <span class="home-week__name" aria-hidden="true">${esc(cell.short)}</span>
    </li>`).join('');
  $('home-week-prev').hidden = !week.previousLine;
  $('home-week-prev').textContent = week.previousLine;
}

// The three numbers: words in progress, new words today, the right share of the last 7 days.
function renderHomeNumbers() {
  const counts = ui.home.practiceCounts;
  const numbers = buildHomeNumbers({
    learning: ui.home.learning,
    introducedToday: counts?.introducedToday,
    goodShare7Days: counts?.goodShare,
  });
  $('home-numbers').innerHTML = numbers.map(number => `<div class="stat-tile home-number">
      <span class="stat-tile__value">${esc(number.value)}</span>
      <span class="stat-tile__label">${esc(number.label)}</span>
    </div>`).join('');
}

// The next medal: the locked one closest to done. Hidden when the medals are not read or none has progress.
function renderHomeAchievement() {
  const medals = ui.achievements.data?.achievements;
  const next = medals ? pickNextAchievement(medals) : null;
  $('home-achievement').hidden = !next;
  if (!next) return;
  $('home-achievement-title').textContent = `Наступне досягнення: «${next.title}»`;
  $('home-achievement-line').textContent = next.line;
}

// ---------- Вчити (§4) ----------

// What the resume strip continues: a running custom drill first, then the daily set that has answers and words left.
function currentResumeView() {
  const drill = ui.custom;
  const session = ui.fsrs;
  const waiting = session.waiting.uk_nl.length + session.waiting.nl_uk.length;
  const drillWaiting = drill.waiting.uk_nl.length + drill.waiting.nl_uk.length;
  return buildResumeView({
    custom: drill.status === 'ready' ? { left: drill.queue.length + drillWaiting } : null,
    fsrs: session.status === 'ready'
      ? { kind: session.kind, answered: session.answered.size > 0, left: session.queue.length + waiting }
      : null,
  });
}

// The resume strip goes back to the practice as it was: the drill on screen, or the daily set's mode.
function resumeLearnPractice() {
  const view = currentResumeView();
  if (!view) return;
  if (view.mode === 'custom') {
    // The drill on screen reopens in its own mode, not the last daily mode.
    ui.practice.mode = ui.custom.mode;
    showTab('practice');
    focusTabHeading();
  } else openFsrsPractice(view.mode);
}

// Every number of Вчити: the cards and tiles. An unknown count shows «…», never «undefined».
function renderLearn() {
  const resume = currentResumeView();
  $('learn-resume').hidden = !resume;
  if (resume) {
    $('learn-resume-title').textContent = resume.title;
    $('learn-resume-line').textContent = resume.line;
  }
  const counts = ui.home.practiceCounts;
  const introduced = counts?.introducedToday ?? NaN;
  const owed = counts?.reviewOwed ?? NaN;
  const setSize = counts?.setSize;
  // The words still new are read from the word list: it is loaded with the page.
  const newLeft = state.words.filter(word => word.status === 'new').length;
  $('learn-new-line').textContent = formatLearnNewLine(introduced, newLeft, setSize);
  $('learn-new-fill').style.width = `${computeLearnNewPercent(introduced, setSize)}%`;
  $('learn-new-pill').textContent = formatLearnNewPill(introduced, setSize);
  $('learn-new-done').hidden = !isLearnNewDone(introduced, setSize);
  $('learn-review-line').textContent = formatLearnReviewLine(owed);
  $('learn-review-done').hidden = owed !== 0;
  $('learn-struggling-line').textContent = formatLearnStrugglingLine(ui.home.strugglingCount);
  $('learn-phrases-line').textContent = formatLearnPhrasesLine(counts?.phraseSetLeft);
  renderLearnDecks();
}

// «Мої колоди»: «Усі слова», then the decks of the list, then «Нова колода».
function renderLearnDecks() {
  const all = el('button', '', 'learn-deck');
  all.type = 'button';
  all.dataset.learnAct = 'cards';
  all.append(el('span', 'Усі слова', 'learn-deck__name'), el('span', `Картки · ${formatWordTotal(state.words.length)}`, 'muted learn-deck__line'));
  const deckButtons = decks.list.map(deck => {
    const button = el('button', '', 'learn-deck');
    button.type = 'button';
    button.dataset.deckId = String(deck.id);
    button.disabled = !deck.word_count;
    button.append(el('span', deck.name, 'learn-deck__name'), el('span', formatDeckWordCount(deck.word_count), 'muted learn-deck__line'));
    return button;
  });
  const add = el('button', '', 'learn-deck learn-deck--new');
  add.type = 'button';
  add.dataset.learnAct = 'new-deck';
  add.append(createLineIcon(ADD_ICON_PATH), el('span', 'Нова колода', 'learn-deck__name'));
  $('learn-decks').replaceChildren(all, ...deckButtons, add);
}

// A deck practices from here; the cards and the new deck open their tabs.
function handleLearnDecksClick(event) {
  const button = event.target.closest('button[data-learn-act], button[data-deck-id]');
  if (!button) return;
  if (button.dataset.learnAct === 'cards') {
    showTab('cards');
    focusTabHeading();
  } else if (button.dataset.learnAct === 'new-deck') {
    showTab('decks');
    startNewDeck();
  } else {
    const deck = decks.list.find(item => item.id === Number(button.dataset.deckId));
    if (deck) practiceDeck(deck);
  }
}

// Важкі слова from Вчити or Головна: «Назад» of the drill returns there.
function handleHomeStrugglingTile() {
  showTab('practice');
  focusTabHeading();
  startStrugglingDrill('learn');
}

// ---------- Головна: ціль на день ----------

// The goal card's ring and line. A card with no goal (the request failed) stays hidden.
function renderHomeGoal() {
  const card = $('home-goal');
  const goal = ui.goal;
  card.hidden = !goal;
  if (!goal) return;
  const view = buildGoalView({ goal: goal.goal, answers: goal.today.answers });
  card.classList.toggle('goal-card--reached', view.reached);
  $('home-goal-arc').style.strokeDashoffset = String(100 - view.percent);
  $('home-goal-answers').textContent = view.number;
  $('home-goal-of').textContent = view.ofText;
  $('home-goal-line').textContent = view.line;
}

// The petals burst once per day, the first time the goal is seen reached on Головна.
function celebrateGoalOnce() {
  const goal = ui.goal;
  if (!goal || !buildGoalView({ goal: goal.goal, answers: goal.today.answers }).reached) return;
  let celebrated = null;
  try { celebrated = localStorage.getItem('goalCelebrated'); } catch { /* storage unavailable */ }
  if (celebrated === goal.today.date) return;
  try { localStorage.setItem('goalCelebrated', goal.today.date); } catch { /* storage unavailable */ }
  // The stored date already keeps it to once a day, so the petals drop directly.
  dropPetals($('home-goal'), 24);
}

function renderProfileGoal() {
  $('profile-goal').hidden = !ui.goal;
  const input = $('goal-input');
  if (ui.goal && document.activeElement !== input) input.value = String(ui.goal.goal);
}

// The goal is read when Головна or Профіль opens. A failed read hides the goal card and the goal field.
async function loadGoal() {
  try {
    ui.goal = await api.getGoal();
  } catch {
    ui.goal = null;
  }
  renderHomeGoal();
  renderProfileGoal();
  if (ui.tab === 'home') celebrateGoalOnce();
}

async function handleGoalSave(event) {
  event.preventDefault();
  const message = $('goal-message');
  const value = Number($('goal-input').value);
  if (!Number.isInteger(value) || value < 5 || value > 500) {
    message.textContent = 'Ціль має бути від 5 до 500 відповідей.';
    return;
  }
  try {
    ui.goal = await api.saveGoal(value);
    message.textContent = 'Збережено';
    renderHomeGoal();
    renderProfileGoal();
  } catch (error) {
    message.textContent = error.message || 'Не вдалося зберегти';
  }
}

// ---------- Що я вже знаю (plan §4) ----------

const KNOWN_CHECK_BATCH = 20;

// A new batch of the new words; the tab opens with it and «Далі» loads the next one.
async function loadKnownCheck() {
  const check = ui.knownCheck;
  if (check.status === 'loading' || check.status === 'saving') return;
  Object.assign(check, { status: 'loading', words: [], known: [], result: null, message: 'Завантаження…' });
  renderKnownCheck();
  try {
    const listing = await api.getKnownCheck(KNOWN_CHECK_BATCH);
    check.words = listing.words;
    // No new words left: the batch is empty and the result shows the end line.
    check.result = listing.words.length ? null : { line: '', nextLabel: '', endLine: 'Нових слів більше немає' };
    check.status = 'ready';
    check.message = '';
  } catch (error) {
    check.words = [];
    check.status = 'failed';
    check.message = error.message || 'Не вдалося завантажити слова';
  }
  renderKnownCheck();
}

function buildKnownCheckChip(word, index) {
  const chip = el('button', formatKnownCheckChip(word), 'known-check__chip');
  chip.type = 'button';
  chip.dataset.index = String(index);
  return chip;
}

// The chips' «знаю» state (aria-pressed; the CSS draws the check).
function syncKnownCheckChips() {
  const check = ui.knownCheck;
  for (const chip of $('known-check-chips').children) {
    const wordId = check.words[Number(chip.dataset.index)].id;
    chip.setAttribute('aria-pressed', String(check.known.includes(wordId)));
  }
}

function renderKnownCheck() {
  const check = ui.knownCheck;
  const result = check.result;
  const busy = check.status === 'loading' || check.status === 'saving';
  $('known-check-message').textContent = check.message;
  $('known-check-chips').replaceChildren(...(result ? [] : check.words.map(buildKnownCheckChip)));
  $('known-check-actions').hidden = Boolean(result) || !check.words.length;
  $('known-check-done').disabled = busy;
  $('known-check-all').disabled = busy;
  $('known-check-result').hidden = !result;
  if (result) {
    $('known-check-result-line').hidden = !result.line;
    $('known-check-result-line').textContent = result.line;
    $('known-check-next').hidden = !result.nextLabel;
    $('known-check-next').textContent = result.nextLabel;
    $('known-check-next').disabled = busy;
    $('known-check-end').hidden = !result.endLine;
    $('known-check-end').textContent = result.endLine;
  }
  syncKnownCheckChips();
}

function handleKnownCheckChipClick(event) {
  const chip = event.target.closest('button[data-index]');
  const check = ui.knownCheck;
  if (!chip || check.status !== 'ready' || check.result) return;
  check.known = toggleKnownCheckChoice(check.known, check.words[Number(chip.dataset.index)].id);
  syncKnownCheckChips();
}

function handleKnownCheckAll() {
  const check = ui.knownCheck;
  if (check.status !== 'ready' || check.result) return;
  check.known = check.words.map(word => word.id);
  syncKnownCheckChips();
}

// «Готово»: the chosen words become known, the rest of the batch stay new.
async function handleKnownCheckDone() {
  const check = ui.knownCheck;
  if (check.status !== 'ready' || check.result || !check.words.length) return;
  const payload = buildKnownCheckPayload(check.words.map(word => word.id), check.known);
  check.status = 'saving';
  check.message = '';
  renderKnownCheck();
  try {
    const answer = await api.postKnownCheck(payload.known_ids, payload.unknown_ids);
    check.result = buildKnownCheckResult({ known: answer.known, remaining: answer.remaining });
  } catch (error) {
    check.message = error.message || 'Не вдалося зберегти';
  }
  check.status = 'ready';
  renderKnownCheck();
}

// Practice in the de/het mode: Головна «Артикль» and the Колоди card.
function openArticlePractice() {
  ui.practice.mode = 'art';
  $('practice-input').value = '';
  pickArticleQuestion();
  showTab('practice');
  focusTabHeading();
}

// Practice in one of the FSRS modes: Головна's Нові слова and Запам'ятовування tiles.
function openFsrsPractice(mode) {
  ui.practice.mode = mode;
  $('practice-input').value = '';
  showTab('practice');
  focusTabHeading();
}

// ---------- Профіль: поточна глава (plan §4) ----------

async function loadChapter() {
  try {
    ui.chapter = (await api.getChapter()).chapter;
  } catch {
    ui.chapter = null;
  }
  renderProfileChapter();
}

function renderProfileChapter() {
  $('profile-chapter').hidden = ui.chapter == null;
  const input = $('chapter-input');
  if (ui.chapter != null && document.activeElement !== input) input.value = String(ui.chapter);
}

async function handleChapterSave(event) {
  event.preventDefault();
  const message = $('chapter-message');
  const chapter = parseChapterInput($('chapter-input').value);
  if (chapter === null) {
    message.textContent = 'Глава має бути від 1 до 99.';
    return;
  }
  try {
    ui.chapter = (await api.saveChapter(chapter)).chapter;
    message.textContent = 'Збережено';
    renderProfileChapter();
  } catch (error) {
    message.textContent = error.message || 'Не вдалося зберегти';
  }
}

// ---------- Тиждень у підсумку (story slides) ----------

const WEEK_SLIDE_MS = 4000;
// The background of each slide, in turn (light palette tokens).
const WEEK_TINTS = ['--garden-peach', '--garden-sand', '--garden-blush', '--garden-tint', '--garden-mustard', '--garden-periwinkle'];
let weekTimer = 0;

function stopWeekTimer() {
  clearTimeout(weekTimer);
  weekTimer = 0;
}

// The next slide comes after WEEK_SLIDE_MS; the last one stays.
function scheduleWeekAdvance() {
  stopWeekTimer();
  const { slides, index } = ui.week;
  if (ui.tab !== 'week' || index >= slides.length - 1) return;
  weekTimer = setTimeout(() => goWeekSlide(ui.week.index + 1), WEEK_SLIDE_MS);
}

async function loadWeek() {
  const period = ui.week.period;
  Object.assign(ui.week, { status: 'loading', slides: [], index: 0 });
  stopWeekTimer();
  renderWeek();
  try {
    const week = await api.getWeek(period);
    if (ui.week.period !== period) return;
    Object.assign(ui.week, { status: 'ready', slides: buildWeekSlides(week, ui.week.period) });
  } catch {
    if (ui.week.period !== period) return;
    ui.week.status = 'failed';
  }
  renderWeek();
}

function renderWeek() {
  for (const button of document.querySelectorAll('#week-periods [data-week-period]')) {
    button.setAttribute('aria-pressed', String(button.dataset.weekPeriod === ui.week.period));
  }
  const messageByStatus = { loading: 'Завантаження…', failed: 'Не вдалося завантажити тиждень' };
  $('week-message').textContent = messageByStatus[ui.week.status] ?? '';
  const hasSlides = ui.week.status === 'ready' && ui.week.slides.length > 0;
  $('week-story').hidden = !hasSlides;
  if (hasSlides) renderWeekSlide();
  else stopWeekTimer();
}

// The progress segments on top, then the slide. The slide rises in; its number counts up when it has one.
function renderWeekSlide() {
  const { slides, index } = ui.week;
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  $('week-progress').replaceChildren(...slides.map((_, position) => {
    const segment = document.createElement('span');
    segment.className = 'week-story__segment';
    if (position < index || (position === index && isLast)) segment.classList.add('week-story__segment--done');
    if (position === index && !isLast) segment.classList.add('week-story__segment--timed');
    const fill = document.createElement('span');
    fill.className = 'week-story__fill';
    segment.append(fill);
    return segment;
  }));
  $('week-slide').style.setProperty('--week-tint', `var(${WEEK_TINTS[index % WEEK_TINTS.length]})`);
  // A count-up of the slide before must not write its number over this one.
  stopCountUp([$('week-slide-big')]);
  $('week-slide-title').textContent = slide.title;
  $('week-slide-big').textContent = slide.big;
  $('week-slide-text').textContent = slide.text;
  $('week-slide-big').classList.toggle('week-story__big--text', slide.id === 'empty');
  replayClass($('week-slide'), 'week-slide--in');
  if (slide.countUp) countUpNumbers([$('week-slide-big')]);
  scheduleWeekAdvance();
}

// Moves to a slide; the index stays inside the slides (no loop).
function goWeekSlide(index) {
  const { slides } = ui.week;
  const next = Math.min(Math.max(index, 0), slides.length - 1);
  if (!slides.length || next === ui.week.index) return;
  ui.week.index = next;
  renderWeekSlide();
}

// The right half of the story goes on, the left half goes back.
function handleWeekZoneClick(event) {
  const zone = event.target.closest('[data-week-step]');
  if (!zone) return;
  goWeekSlide(ui.week.index + Number(zone.dataset.weekStep));
}

function handleWeekPeriodClick(event) {
  const button = event.target.closest('[data-week-period]');
  if (!button || button.dataset.weekPeriod === ui.week.period) return;
  ui.week.period = button.dataset.weekPeriod;
  loadWeek();
}

// ---------- statistics ----------

// The period's activity and the vocabulary counts, fetched each time the page or the period changes. A reply for
// a period no longer chosen is dropped.
async function loadStats() {
  const stats = ui.stats;
  const period = stats.period;
  stats.status = stats.activity ? 'refreshing' : 'loading';
  renderStats();
  try {
    const [activity, overview] = await Promise.all([api.getActivity(period), api.getStats()]);
    if (ui.stats.period !== period) return;
    Object.assign(stats, { activity, overview, status: 'ready' });
  } catch (error) {
    if (ui.stats.period !== period) return;
    stats.status = 'failed';
    notice(error.message || 'Не вдалося завантажити статистику');
  }
  stats.selectedBarKey = null;
  renderStats();
}

// ---------- Статистика: календар занять ----------

// The last 12 weeks, one cell a day. Loaded when Статистика opens; a failed load hides the card.
async function loadCalendar() {
  try {
    // 12 columns exactly: 11 full weeks and this week up to today.
    const daysThisWeek = (new Date().getDay() + 6) % 7 + 1;
    const { days } = await api.getCalendar(77 + daysThisWeek);
    ui.calendar.view = buildCalendarGrid(days);
  } catch {
    ui.calendar.view = null;
  }
  renderCalendar();
}

function renderCalendar() {
  const view = ui.calendar.view;
  $('stats-calendar').hidden = !view;
  if (!view) return;
  // The cells pop in as a wave only the first time the card renders in this visit.
  const animate = !ui.calendar.animated;
  ui.calendar.animated = true;
  const selected = ui.calendar.selected;
  $('stats-calendar-grid').innerHTML = view.weeks.map((week, column) => week.map(cell => {
    if (!cell) return '<span class="calendar__spacer" aria-hidden="true"></span>';
    const classes = ['calendar__cell', `calendar__cell--l${cell.level}`];
    if (animate) classes.push('calendar__cell--pop');
    return `<button type="button" class="${classes.join(' ')}" style="--col: ${column}" data-date="${esc(cell.date)}"
      aria-label="${esc(cell.label)}" aria-pressed="${String(cell.date === selected)}"></button>`;
  }).join('')).join('');
  const chosen = view.weeks.flat().find(cell => cell?.date === selected);
  $('stats-calendar-detail').textContent = chosen ? chosen.label : 'Торкнися дня, щоб побачити деталі.';
}

// A tap on a day shows its numbers under the grid; the grid itself is not rebuilt (its wave may still be running).
function handleCalendarClick(event) {
  const cell = event.target.closest('button[data-date]');
  if (!cell) return;
  ui.calendar.selected = cell.dataset.date;
  for (const button of $('stats-calendar-grid').querySelectorAll('button[data-date]')) {
    button.setAttribute('aria-pressed', String(button.dataset.date === cell.dataset.date));
  }
  $('stats-calendar-detail').textContent = cell.getAttribute('aria-label');
}

// «Зараз» of the streak: a flickering flame, and digits that roll when the streak grew since it was last seen.
function decorateStreakTile(current) {
  const value = document.querySelector('#stats-streak .stat-tile__value');
  if (!value || !Number.isInteger(current)) return;
  let seen = null;
  try { seen = localStorage.getItem('streakSeen'); } catch { /* storage unavailable */ }
  const word = value.textContent.replace(/^\d+\s*/, '');
  const digits = document.createElement('span');
  digits.className = 'odometer';
  value.classList.add('streak-value');
  value.dataset.streak = String(current);
  value.replaceChildren(makeFlame(), digits, document.createTextNode(` ${word}`));
  // On the page first: a detached element has no start position to roll from.
  renderOdometer(digits, current, chooseStreakRollStart(seen, current));
  try { localStorage.setItem('streakSeen', String(current)); } catch { /* storage unavailable */ }
}

function renderTiles(tiles) {
  return tiles.map(tile => `
    <div class="stat-tile">
      <span class="stat-tile__label">${esc(tile.label)}</span>
      <span class="stat-tile__value">${esc(tile.value)}</span>
      ${tile.delta ? `<span class="stat-tile__delta">${esc(tile.delta)}</span>` : ''}
    </div>`).join('');
}

function renderStats() {
  const stats = ui.stats;
  for (const button of document.querySelectorAll('#stats-periods [data-period]')) {
    button.setAttribute('aria-pressed', String(button.dataset.period === stats.period));
  }
  const messageByStatus = { loading: 'Завантаження…', failed: 'Не вдалося завантажити статистику' };
  $('stats-message').textContent = messageByStatus[stats.status] ?? '';
  const hasData = !!stats.activity && stats.status !== 'loading' && stats.status !== 'failed';
  $('stats-content').hidden = !hasData;
  if (!hasData) {
    $('stats-range').textContent = '';
    return;
  }
  const { activity, overview } = stats;
  $('stats-range').textContent = formatActivityRange(activity);
  $('stats-tiles').innerHTML = renderTiles(buildActivityTiles(activity));

  const chartView = buildChartView(activity.chart, activity.period);
  $('stats-chart-title').textContent = chartView.title;
  $('stats-chart').innerHTML = chartView.bars.map(bar => `
    <button type="button" class="bar-chart__column" data-bar-key="${esc(bar.key)}"
      aria-pressed="${String(bar.key === stats.selectedBarKey)}" aria-label="${esc(bar.detail)}">
      <span class="bar-chart__bar" style="height: ${bar.heightPercent}%"></span>
      ${bar.label ? `<span class="bar-chart__label" aria-hidden="true">${esc(bar.label)}</span>` : ''}
    </button>`).join('');
  const selectedBar = chartView.bars.find(bar => bar.key === stats.selectedBarKey);
  $('stats-chart-detail').textContent = selectedBar?.detail
    ?? (chartView.isEmpty ? 'За цей період відповідей немає.' : 'Торкніться стовпчика, щоб побачити деталі.');

  // A re-render keeps the decorated value of the same streak, so a roll in progress plays to its end.
  const shownStreak = document.querySelector('#stats-streak .streak-value');
  $('stats-streak').innerHTML = renderTiles(buildStreakTiles(activity.streak));
  if (shownStreak?.dataset.streak === String(activity.streak.current)) {
    document.querySelector('#stats-streak .stat-tile__value').replaceWith(shownStreak);
  } else if (ui.tab === 'stats') {
    // A render behind another tab would use the roll up unseen.
    decorateStreakTile(activity.streak.current);
  }
  $('stats-hardest').innerHTML = activity.hardest_words.length
    ? activity.hardest_words.map(word => `<li>${esc(formatHardestWord(word))}</li>`).join('')
    : '<li class="muted">Помилок за період немає.</li>';
  $('stats-overview').innerHTML = renderTiles(buildOverviewTiles(overview));
}

function handleStatsPeriodClick(event) {
  const button = event.target.closest('button[data-period]');
  if (!button || button.dataset.period === ui.stats.period) return;
  ui.stats.period = button.dataset.period;
  try { localStorage.setItem('statsPeriod', ui.stats.period); } catch { /* storage unavailable */ }
  loadStats();
}

// A bar shows its numbers under the chart on tap or hover; a second tap hides them. Only the pressed state and the
// detail line change, so the chart is not rebuilt under the pointer.
function handleChartBarSelect(event, { isToggle }) {
  const column = event.target.closest('[data-bar-key]');
  if (!column) return;
  const key = column.dataset.barKey;
  if (!isToggle && ui.stats.selectedBarKey === key) return;
  ui.stats.selectedBarKey = isToggle && ui.stats.selectedBarKey === key ? null : key;
  for (const otherColumn of $('stats-chart').querySelectorAll('[data-bar-key]')) {
    otherColumn.setAttribute('aria-pressed', String(otherColumn.dataset.barKey === ui.stats.selectedBarKey));
  }
  $('stats-chart-detail').textContent = ui.stats.selectedBarKey === null
    ? 'Торкніться стовпчика, щоб побачити деталі.'
    : column.getAttribute('aria-label');
}

// ---------- delete confirmation (one dialog for every word) ----------

// onConfirm runs only after the learner presses "Видалити" in the dialog.
let pendingConfirm = null;

function askDeleteWord(word, onConfirm) {
  askConfirm({
    title: 'Видалити слово?',
    text: `Ви впевнені, що хочете видалити слово "${word.nl}"? ` +
      'Історію повторень і лічильник помилок цього слова теж буде видалено.',
    onConfirm,
  });
}

// The shared delete dialog with its own title and text; only "Видалити" runs onConfirm.
function askConfirm({ title, text, onConfirm }) {
  pendingConfirm = { onConfirm };
  $('delete-dialog-title').textContent = title;
  $('delete-dialog-text').textContent = text;
  $('delete-dialog').showModal();
  $('delete-dialog-cancel').focus();
}

// The word leaves the practice queue at once, then the server delete runs and the words list is refetched.
function deleteWordEverywhere(wordId) {
  forgetDeletedWord(wordId);
  act(() => api.deleteWord(wordId), ['words', 'topics']);
}

// ---------- 1 · Словник ----------

// Fills a category select: the first option is the empty choice, the rest are WORD_CATEGORIES in their order.
function fillCategorySelect(select, emptyLabel) {
  select.innerHTML = `<option value="">${esc(emptyLabel)}</option>` +
    WORD_CATEGORIES.map(category => `<option value="${esc(category.id)}">${esc(category.name)}</option>`).join('');
}

// The rows of Словник, one per word, newest first. Built once per data change (state.words is replaced only when it
// changed); a search, a filter chip or the category only toggles each row's hidden.
const dictionary = { words: null, entries: [], rows: [] };

function buildDictionaryRows() {
  const sorted = [...state.words].sort((a, b) => b.added_at - a.added_at);
  $('words-list').innerHTML = sorted.map(word => {
    const article = word.article ? `<span class="art">${esc(word.article)}</span> ` : '';
    const chips = buildWordChips(word)
      .map(chip => `<span class="dict-chip dict-chip--${esc(chip.tone)}">${esc(chip.text)}</span>`).join('');
    return `<li class="dict-row"><button class="dict-row__button" type="button" data-act="wopen" data-id="${word.id}">` +
      `<span class="dict-row__word">${article}${esc(word.nl)}</span>` +
      `<span class="dict-row__translation">${esc(word.uk)}</span>` +
      (chips ? `<span class="dict-row__chips">${chips}</span>` : '') +
      '</button></li>';
  }).join('');
  dictionary.words = state.words;
  dictionary.entries = sorted.map(buildDictionaryEntry);
  dictionary.rows = [...$('words-list').children];
}

// Shows the rows that the search, the filter chip and the category let through.
function renderTable() {
  if (dictionary.words !== state.words) buildDictionaryRows();
  const { q, filter, category } = ui.table;
  const criteria = { query: foldSearchText(q), filter, category };
  let shown = 0;
  dictionary.entries.forEach((entry, index) => {
    const row = dictionary.rows[index];
    const hide = !matchesDictionaryFilter(entry, criteria);
    if (row.hidden !== hide) row.hidden = hide;
    if (!hide) shown += 1;
  });
  const empty = $('dict-empty');
  empty.hidden = shown > 0;
  empty.textContent = state.words.length ? 'Нічого не знайдено.' : 'Слів поки немає.';
  for (const button of document.querySelectorAll('#tab-table [data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  $('table-category').value = category;
  syncOpenWordSheet();
}

function findSheetWord() {
  return state.words.find(stored => stored.id === ui.table.sheetWordId);
}

// Marks the segmented button of one priority value (auto, first, later) inside a container.
function setPriorityChoice(container, value) {
  for (const button of container.querySelectorAll('[data-priority]')) {
    button.setAttribute('aria-pressed', String(button.dataset.priority === value));
  }
}

// Like act, but a failure is shown in the open sheet: the notice line sits behind the dialog.
async function actInSheet(fn, keys, message) {
  try {
    await fn();
    if (keys.length) await refresh(keys);
    return true;
  } catch (error) {
    message.textContent = error.offline ? OFFLINE_WRITE_NOTICE : error.message || 'Помилка';
    return false;
  }
}

// ----- «Додати слово» sheet -----

function openAddSheet() {
  const form = $('word-form');
  form.reset();
  form.elements.priority.value = 'auto';
  setPriorityChoice(form, 'auto');
  $('word-add-message').textContent = '';
  $('word-add-sheet').showModal();
  form.elements.nl.focus();
}

// The form stays open after a save, empty, for the next word (as the old add form did).
async function handleWordAdd(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(['nl', 'uk', 'article', 'category', 'section', 'example_nl', 'example_uk', 'priority']
    .map(field => [field, form.elements[field].value]));
  const { body, priorityTag, error } = buildNewWordBody(values);
  if (error) {
    form.elements[error].focus();
    return;
  }
  let created = null;
  const saved = await actInSheet(async () => {
    created = await api.addWord(body);
  }, ['words', 'topics'], $('word-add-message'));
  if (!saved) return;
  // The word is saved: the form is cleared even if the tag then fails, so «Додати» never makes a second copy.
  form.reset();
  form.elements.priority.value = 'auto';
  setPriorityChoice(form, 'auto');
  $('word-add-message').textContent = '';
  if (priorityTag) {
    const isTagSaved = await actInSheet(() => api.setWordPriorityTag(created.id, priorityTag), ['words'],
      $('word-add-message'));
    if (!isTagSaved) $('word-add-message').textContent = `Слово додано, але пріоритет не збережено. ${$('word-add-message').textContent}`;
  }
  form.elements.nl.focus();
}

// ----- the word sheet: priority at once, and «Видалити» -----

// Saves the tag at once. A failed save puts the segmented control back to the word's stored tag.
async function handleSheetPriorityClick(event) {
  const button = event.target.closest('button[data-priority]');
  const word = findSheetWord();
  if (!button || !word) return;
  const choice = PRIORITY_TAG_CHOICES.find(option => option.value === button.dataset.priority);
  const container = $('word-sheet-priority');
  setPriorityChoice(container, choice.value);
  const message = $('word-sheet-priority-message');
  message.textContent = '';
  // The message sits in the sheet: the page notice would be hidden behind it.
  const isSaved = await actInSheet(() => api.setWordPriorityTag(word.id, choice.tag), ['words'], message);
  if (!isSaved) setPriorityChoice(container, word.priority_tag || 'auto');
}

function handleSheetDelete() {
  const word = findSheetWord();
  if (!word) return;
  askDeleteWord(word, () => {
    deleteWordEverywhere(word.id);
    $('word-sheet').close();
    $('table-q').focus();
  });
}

// ----- Часті слова, яких бракує -----

// The card shows one of its parts: the button (idle), the growing pot (loading) or the checklist (list).
function setSuggestView(view) {
  $('suggest-button').hidden = view !== 'idle';
  $('suggest-loading').hidden = view !== 'loading';
  $('suggest-form').hidden = view !== 'list';
  if (view === 'loading') {
    const pot = $('suggest-loading-pot');
    if (!pot.firstChild) pot.append(makeGrowingPot());
  }
}

async function loadWordSuggestions() {
  const message = $('suggest-message');
  message.textContent = '';
  ui.suggest.items = [];
  setSuggestView('loading');
  try {
    const { suggestions = [] } = await api.getWordSuggestions(30);
    ui.suggest.items = suggestions;
    if (!suggestions.length) {
      setSuggestView('idle');
      message.textContent = 'Нових слів не знайдено.';
      return;
    }
    $('suggest-list').innerHTML = suggestions.map((suggestion, index) =>
      `<li class="deck-row"><label class="deck-row__label">` +
      `<input class="deck-row__check" type="checkbox" data-index="${index}" checked>` +
      `<span class="deck-row__text"><span class="deck-row__word">${esc(formatSuggestionLine(suggestion))}</span></span>` +
      '</label></li>').join('');
    updateSuggestCount();
    setSuggestView('list');
  } catch (error) {
    setSuggestView('idle');
    message.textContent = error.offline ? OFFLINE_WRITE_NOTICE : error.message || 'Помилка';
  }
}

function updateSuggestCount() {
  const count = $('suggest-list').querySelectorAll('input:checked').length;
  $('suggest-add').textContent = `Додати вибрані (${count})`;
  $('suggest-add').disabled = count === 0;
}

async function handleSuggestionAdd(event) {
  event.preventDefault();
  const chosen = [...$('suggest-list').querySelectorAll('input:checked')]
    .map(input => ui.suggest.items[Number(input.dataset.index)]);
  if (!chosen.length) return;
  $('suggest-add').disabled = true;
  // One request for all of them: a failure keeps the checklist on screen to try again.
  let result = null;
  await act(async () => {
    result = await api.addWords(chosen.map(buildSuggestionWordBody));
  }, ['words', 'topics']);
  $('suggest-add').disabled = false;
  if (!result) return;
  ui.suggest.items = [];
  setSuggestView('idle');
  const addedCount = result.added?.length ?? 0;
  $('suggest-message').textContent = addedCount ? formatAddedWords(addedCount) : '';
}

// A live refresh while the sheet is open shows the word's new values, or closes the sheet if it was deleted. An open
// edit form is left as it is.
function syncOpenWordSheet() {
  if (!$('word-sheet').open) return;
  const word = state.words.find(stored => stored.id === ui.table.sheetWordId);
  if (!word) $('word-sheet').close();
  else if ($('word-sheet-edit').hidden) openWordSheet(word);
}

// The word sheet: details of one word, and «Змінити» to edit it. Delete stays in the table row.
function openWordSheet(word) {
  ui.table.sheetWordId = word.id;
  $('word-sheet-priority-message').textContent = '';
  setWordSheetEditing(false);
  const view = buildWordDetailView(word);
  const title = $('word-sheet-title');
  title.innerHTML = `${view.article ? `<span class="art">${esc(view.article)}</span> ` : ''}${esc(view.dutch)}`;
  $('word-sheet-translation').textContent = view.translation;
  const hasExample = Boolean(view.exampleDutch || view.exampleUkrainian);
  $('word-sheet-example').hidden = !hasExample;
  $('word-sheet-example-nl').textContent = view.exampleDutch;
  $('word-sheet-example-uk').textContent = view.exampleUkrainian;
  $('word-sheet-details').innerHTML = view.details
    .map(([label, value]) => `<div class="sheet__detail"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
  setPriorityChoice($('word-sheet-priority'), word.priority_tag || 'auto');
  if (!$('word-sheet').open) $('word-sheet').showModal();
}

// The sheet shows either the word's details or its edit form.
function setWordSheetEditing(isEditing) {
  $('word-sheet-edit').hidden = !isEditing;
  $('word-sheet-view-actions').hidden = isEditing;
  $('word-sheet-translation').hidden = isEditing;
  $('word-sheet-details').hidden = isEditing;
  $('word-sheet-priority').hidden = isEditing;
  if (isEditing) $('word-sheet-example').hidden = true;
}

function startWordEdit() {
  const word = state.words.find(stored => stored.id === ui.table.sheetWordId);
  if (!word) return;
  const form = $('word-sheet-edit');
  for (const field of ['nl', 'uk', 'section', 'example_nl', 'example_uk']) form.elements[field].value = word[field] ?? '';
  form.elements.article.value = word.article || '';
  form.elements.category.value = word.category || '';
  setWordSheetEditing(true);
  form.elements.uk.focus();
}

// Saves only the changed fields, then shows the details again. The practice on screen gets the new texts at once.
async function saveWordEdit() {
  const form = $('word-sheet-edit');
  const word = state.words.find(stored => stored.id === ui.table.sheetWordId);
  if (!word) return;
  const values = Object.fromEntries(['nl', 'uk', 'article', 'category', 'section', 'example_nl', 'example_uk']
    .map(field => [field, form.elements[field].value]));
  const { patch, error } = buildWordEditPatch(word, values);
  if (error) {
    form.elements[error].focus();
    return;
  }
  if (!Object.keys(patch).length) {
    openWordSheet(word);
    return;
  }
  const updated = await act(() => api.updateWord(word.id, patch), ['words', 'topics']);
  if (!updated) return;
  applyWordEditToPractice(updated);
  const fresh = state.words.find(stored => stored.id === word.id);
  if (fresh) openWordSheet(fresh);
}

// The practice and the drill hold their own copies of the words: the edited texts replace theirs.
function applyWordEditToPractice(updated) {
  const changes = { nl: updated.nl, uk: updated.uk, article: updated.article || '' };
  const session = ui.fsrs;
  const drill = ui.custom;
  const lists = [session.queue, drill.words, drill.queue];
  for (const direction of ROUND_DIRECTIONS) lists.push(session.waiting[direction], drill.waiting[direction]);
  const copies = lists.flat();
  if (session.current) copies.push(session.current.word);
  if (drill.current) copies.push(drill.current.word);
  if (ui.practice.current?.word) copies.push(ui.practice.current.word);
  for (const copy of copies) if (copy?.id === updated.id) Object.assign(copy, changes);
  renderPractice();
}

// The word on the practice screen that «Змінити» opens: the daily practice's, the article quiz's or the drill's.
function findEditablePracticeWord() {
  if (isCustomPracticeMode()) return ui.custom.formDeck ? null : ui.custom.current?.word ?? null;
  return findCurrentPracticeWord();
}

// ---------- 2 · Картки ----------

// Text in place of a card while the deck has no card to show.
function formatDeckMessage(status, failedText, emptyText) {
  if (status === 'unconfigured') return 'Практика FSRS ще не налаштована';
  if (status === 'failed') return failedText;
  if (status === 'ready') return emptyText;
  return 'Завантаження…';
}

// Words: today's practice batch (reviews, then new words). Read-only: nothing is graded here.
async function loadCardWords(sessionId) {
  const words = ui.cards.words;
  Object.assign(words, { status: 'loading', deck: [], index: 0 });
  ui.cards.flipped = false;
  renderCards();
  try {
    const batch = await api.getPracticeBatch(sessionId, { allowOfflineCache: true });
    words.deck = [...orderWords(batch.reviews), ...orderWords(batch.new_words)];
    words.status = 'ready';
  } catch (error) {
    if (error.status === 409) {
      words.status = 'unconfigured';
    } else {
      words.status = 'failed';
      notice(error.message || 'Помилка');
    }
  }
  renderCards();
}

// Phrases: today's phrase batch, the same session as the practice; grades are posted once per phrase.
async function loadCardPhrases(sessionId) {
  const phrases = ui.cards.phrases;
  Object.assign(phrases, {
    status: 'loading',
    sessionId,
    calendarDate: formatTodayInAmsterdam(),
    direction: 'uk_nl',
    queue: [],
    waiting: { uk_nl: [], nl_uk: [] },
    lastAnsweredId: null,
    answered: new Set(),
    pendingGradePosts: new Set(),
    tally: { again: 0, hard: 0, good: 0 },
    revealed: false,
    grade: null,
    repeat: false,
    message: '',
  });
  renderCards();
  try {
    const batch = await api.getPhraseBatch(sessionId);
    phrases.waiting = splitIntoRounds({
      reviews: batch.reviews,
      newCards: batch.new_phrases,
      answered: phrases.answered,
      order: orderWords,
    });
    if (startNextRound(phrases) === 'nl_uk') phrases.message = formatRoundStart('nl_uk');
    phrases.status = 'ready';
  } catch (error) {
    if (error.status === 409) {
      phrases.status = 'unconfigured';
    } else {
      phrases.status = 'failed';
      notice(error.message || 'Помилка');
    }
  }
  renderCards();
}

// Words are reloaded on every visit, because Practice grading shrinks today's batch. Phrases load once per Amsterdam
// day, and again on a visit when the last load failed or was not configured.
function ensureCardsBatch() {
  const cards = ui.cards;
  if (cards.mode === 'words') {
    loadCardWords(readSessionId());
    return;
  }
  const isBatchFromEarlierDay = cards.phrases.calendarDate !== formatTodayInAmsterdam();
  if (FSRS_LOAD_STATUSES.includes(cards.phrases.status) || isBatchFromEarlierDay) {
    loadCardPhrases(readSessionId());
  }
}

// One side of a card: the front shows the language given (the chosen one for words, the round's one for phrases), the
// back shows the other one.
function renderCardSide(card, isBackShowing, front = ui.cards.front) {
  const dutchSide = `<span class="card-nl">${card.dutchHtml}</span>`;
  const ukrainianSide = `<span class="card-uk">${esc(card.ukrainianText)}</span>`;
  const exampleLine = card.exampleText ? `<span class="card-ex">${esc(card.exampleText)}</span>` : '';
  const isDutchFront = front === 'nl';
  if (!isBackShowing) return isDutchFront ? dutchSide : ukrainianSide;
  return isDutchFront ? ukrainianSide + exampleLine : dutchSide + exampleLine;
}

function renderCards() {
  const cards = ui.cards;
  $('cards-mode').value = cards.mode;
  $('cards-direction').value = cards.front;
  // The front selector applies to word cards only: phrases turn over in the order of their round.
  $('cards-direction-field').hidden = cards.mode !== 'words';
  $('cards-note').hidden = cards.mode !== 'words';
  if (cards.mode === 'words') renderWordCards();
  else renderPhraseCards();
}

// Words: the batch is finished once «Далі» has passed its last card.
function isWordDeckFinished() {
  const words = ui.cards.words;
  return words.status === 'ready' && words.deck.length > 0 && words.index >= words.deck.length;
}

function renderWordCards() {
  const cards = ui.cards;
  const words = cards.words;
  const isFinished = isWordDeckFinished();
  const word = isFinished ? null : words.deck[words.index];
  const isShowing = words.status === 'ready' && !!word;
  const body = $('card-body');
  $('card-skip-button').hidden = !isShowing || cards.flipped;
  $('card-next').hidden = !isShowing;
  $('card-grades').hidden = true;
  $('card-msg').textContent = '';
  const hasDeck = words.status === 'ready' && words.deck.length > 0;
  $('card-count').textContent = hasDeck ? `Залишилось: ${words.deck.length - words.index}` : '';
  if (!isShowing) {
    const doneText = isFinished ? 'На сьогодні все'
      : formatDeckMessage(words.status, 'Не вдалося завантажити слова', 'На сьогодні слів немає');
    body.innerHTML = `<span class="done">${esc(doneText)}</span>`;
    return;
  }
  // The batch has no examples; they come from the word list when it is loaded.
  const known = state.words.find(stored => stored.id === word.id);
  const exampleText = [known?.example_nl, known?.example_uk].filter(Boolean).join(' — ');
  body.innerHTML = renderCardSide({
    dutchHtml: `${word.article ? `<span class="art">${esc(word.article)}</span> ` : ''}${esc(word.nl)}`,
    ukrainianText: word.uk,
    exampleText,
  }, cards.flipped);
}

function renderPhraseCards() {
  const phrases = ui.cards.phrases;
  const phrase = phrases.queue[0];
  const isShowing = phrases.status === 'ready' && !!phrase;
  const isGraded = phrases.grade !== null;
  const body = $('card-body');
  $('card-skip-button').hidden = !isShowing || phrases.revealed;
  $('card-grades').hidden = !isShowing || !phrases.revealed || isGraded;
  $('card-next').hidden = !isShowing || !isGraded;
  $('card-msg').textContent = isShowing ? phrases.message : '';
  if (isShowing) {
    // Phrases do not rotate in a window, so the count has no "вчимо" part.
    $('card-count').textContent = formatRoundProgress({
      direction: phrases.direction,
      queueLength: phrases.queue.length,
      windowSize: Infinity,
    });
  } else if (phrases.answered.size) {
    const { again, hard, good } = phrases.tally;
    $('card-count').textContent = `Знову: ${again} · Важко: ${hard} · Добре: ${good}`;
  } else {
    $('card-count').textContent = '';
  }
  if (!isShowing) {
    const emptyText = phrases.answered.size ? 'Фрази на сьогодні пройдено' : 'На сьогодні фраз немає';
    body.innerHTML = `<span class="done">${esc(formatDeckMessage(phrases.status, 'Не вдалося завантажити фрази',
      emptyText))}</span>`;
    return;
  }
  body.innerHTML = renderCardSide({
    dutchHtml: esc(phrase.nl),
    ukrainianText: phrase.uk,
    exampleText: phrase.context || '',
  }, phrases.revealed, phrases.direction === 'uk_nl' ? 'uk' : 'nl');
}

// Words: «Далі» moves to the next card; a word never changes a grade here. Past the last card the batch is finished.
function showNextWordCard() {
  const words = ui.cards.words;
  if (words.index >= words.deck.length) return;
  words.index += 1;
  ui.cards.flipped = false;
  renderCards();
}

// Phrases: the card turns over only when it is not turned yet; grading is done with the buttons.
function handleCardClick() {
  const cards = ui.cards;
  if (isTurning($('card'))) return;
  if (cards.mode === 'words') {
    if (!cards.words.deck.length || isWordDeckFinished()) return;
    cards.flipped = !cards.flipped;
  } else {
    if (!cards.phrases.queue.length || cards.phrases.revealed) return;
    cards.phrases.revealed = true;
  }
  turnOver($('card'), renderCards);
}

// A phrase grade from a button, or from «Не знаю» (which grades again). Only the first grade in a session is posted.
function gradeCardPhrase(grade, isSkip) {
  const phrases = ui.cards.phrases;
  const phrase = phrases.queue[0];
  if (!phrase || phrases.grade !== null) return;
  const key = answerKey(phrases.direction, phrase.id);
  phrases.revealed = true;
  phrases.grade = grade;
  phrases.repeat = phrases.answered.has(key);
  if (phrases.repeat) {
    phrases.message = 'Повтор: оцінка не зараховується';
  } else {
    phrases.answered.add(key);
    phrases.tally[grade] += 1;
    phrases.message = `${isSkip ? 'Не знаю. ' : ''}Записано: ${GRADE_LABEL[grade]}`;
    trackPendingPost(phrases.pendingGradePosts, postPhraseGrade(phrase, grade));
  }
  renderCards();
  // The grade buttons are hidden now; «Далі» is the next action.
  $('card-next').focus();
}

// A 409 means the phrase was already graded in this session, which is not an error for the learner: the card on
// screen reads as a repeat. Any other failure undoes the local count of this first grade, so the next first grade
// of the phrase posts again.
async function postPhraseGrade(phrase, grade) {
  const phrases = ui.cards.phrases;
  const { sessionId, answered, direction } = phrases;
  const key = answerKey(direction, phrase.id);
  try {
    await api.gradePracticePhrase({ phrase_id: phrase.id, grade, session_id: sessionId, direction });
  } catch (error) {
    if (error.status === 409) {
      const isStillOnScreen = phrases.sessionId === sessionId && phrases.grade === grade
        && phrases.queue[0]?.id === phrase.id;
      if (isStillOnScreen) {
        phrases.repeat = true;
        phrases.message = 'Повтор: оцінка не зараховується';
        renderCards();
      }
      return;
    }
    if (phrases.answered === answered) {
      answered.delete(key);
      phrases.tally[grade] -= 1;
      renderCards();
    }
    notice(error.message || 'Помилка');
  }
}

// "Далі" after a grade: a phrase graded good leaves the queue; any other phrase comes back at the end. When the round
// runs out, the next round starts (round 2 after round 1); when no round is left, the phrase batch is asked again.
function advanceCardPhrase() {
  const phrases = ui.cards.phrases;
  if (!phrases.queue.length || phrases.grade === null) return;
  const phrase = phrases.queue.shift();
  if (phrases.grade !== 'good') phrases.queue.push(phrase);
  phrases.lastAnsweredId = phrase.id;
  Object.assign(phrases, { revealed: false, grade: null, repeat: false, message: '' });
  if (phrases.queue.length) {
    renderCards();
    return;
  }
  if (!startNextRound(phrases)) {
    refillCardPhrases();
    return;
  }
  if (phrases.direction === 'nl_uk') phrases.message = formatRoundStart('nl_uk');
  renderCards();
}

// The end of the phrase set: the batch is asked again with the same session. The next set continues the deck; without
// one the end message stays.
async function refillCardPhrases() {
  const phrases = ui.cards.phrases;
  const sessionId = phrases.sessionId;
  phrases.status = 'loading';
  renderCards();
  // The last grade must be stored first: the next set is planned from the store.
  await Promise.allSettled([...phrases.pendingGradePosts]);
  if (ui.cards.phrases.sessionId !== sessionId) return;
  let batch;
  try {
    batch = await api.getPhraseBatch(sessionId);
  } catch (error) {
    if (ui.cards.phrases.sessionId === sessionId) {
      phrases.status = 'ready';
      notice(error.message || 'Помилка');
      renderCards();
    }
    return;
  }
  if (ui.cards.phrases.sessionId !== sessionId) return;
  // Each phrase is asked again in every direction it has left; a direction answered in this session is not.
  phrases.queue = [];
  phrases.waiting = splitIntoRounds({
    reviews: batch.reviews,
    newCards: batch.new_phrases,
    answered: phrases.answered,
    order: orderWords,
  });
  phrases.status = 'ready';
  if (startNextRound(phrases) === 'nl_uk') phrases.message = formatRoundStart('nl_uk');
  renderCards();
}

// ---------- 3 · Практика ----------

// Article drill: a random word in rotation (learning or learned) with de or het, never the same word twice in a row.
function listArticleDrillWords() {
  return state.words.filter(word => (word.status === 'learning' || word.status === 'learned') &&
    (word.article === 'de' || word.article === 'het'));
}

// excludedWordId is a word that was just deleted and must not come back in the same question.
function pickArticleQuestion(excludedWordId = null) {
  const practice = ui.practice;
  const pool = listArticleDrillWords().filter(word => word.id !== excludedWordId);
  practice.feedback = null;
  if (!pool.length) {
    practice.current = null;
    return;
  }
  const choices = pool.length > 1 ? pool.filter(word => word.id !== practice.lastWordId) : pool;
  const word = choices[Math.floor(Math.random() * choices.length)];
  practice.current = { word, checked: false };
  practice.lastWordId = word.id;
}

// The word the Practice tab is asking about, or null when there is none (the trash button needs it).
// The custom drill has none: it is not a word the schedule is about.
function findCurrentPracticeWord() {
  if (ui.practice.mode === 'art') return ui.practice.current?.word ?? null;
  if (!isFsrsMode(ui.practice.mode) || ui.fsrs.status !== 'ready' || !ui.fsrs.current) return null;
  return ui.fsrs.current.word;
}

// A practice session is stored as { sessionId, calendarDate } in sessionStorage. The server hides every word graded
// in a session, so a session only lasts for one Amsterdam calendar day. When storage is blocked the same pair
// lives in memory.
function formatTodayInAmsterdam() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
}

function createSessionId() {
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function saveSession(sessionId) {
  memorySession = { sessionId, calendarDate: formatTodayInAmsterdam() };
  try { sessionStorage.setItem(PRACTICE_SESSION_KEY, JSON.stringify(memorySession)); } catch { /* storage unavailable */ }
}

// The stored pair, or null when nothing usable is stored (absent, blocked, or an older plain id).
function readStoredSession() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(PRACTICE_SESSION_KEY) || 'null');
    if (typeof parsed?.sessionId === 'string' && typeof parsed?.calendarDate === 'string') return parsed;
  } catch { /* storage unavailable or not JSON: use the in-memory pair */ }
  return null;
}

// The session id for this visit: the stored one while it belongs to today, otherwise a new session.
function readSessionId() {
  const current = readStoredSession() ?? memorySession;
  if (current?.calendarDate === formatTodayInAmsterdam()) return current.sessionId;
  const sessionId = createSessionId();
  saveSession(sessionId);
  return sessionId;
}

// Opens the FSRS practice of the mode on screen: on the first visit, after a failed or not yet configured load, and when
// the mode's kind differs from the loaded one (Нові слова and Запам'ятовування each load their own batch).
function ensureFsrsSession() {
  if (!isFsrsMode(ui.practice.mode)) return;
  const kind = fsrsKindForMode(ui.practice.mode);
  if (ui.fsrs.kind !== kind || FSRS_LOAD_STATUSES.includes(ui.fsrs.status)) loadFsrsBatch(readSessionId(), kind);
}

// The FSRS session still on screen is the one a request was made for: the same session id, the same kind and the same
// batch load (switching to the other practice and back starts a new load, so an old reply is dropped).
function isSameFsrsSession(sessionId, kind, loadToken) {
  return ui.fsrs.sessionId === sessionId && ui.fsrs.kind === kind && ui.fsrs.loadToken === loadToken;
}

// "Почати знову": a fresh batch under a new session id, of the same kind.
function restartFsrsSession() {
  const sessionId = createSessionId();
  saveSession(sessionId);
  loadFsrsBatch(sessionId, ui.fsrs.kind);
}

// The counts the mode select's line shows, read from a batch; null for a batch without them.
function readBatchCounts(batch) {
  if (!batch.counts) return null;
  return { introducedToday: batch.counts.introduced_today, reviewOwed: batch.counts.review_owed };
}

// Loads the batch of a kind ('new' | 'review') under a session id. A load that a later one overtakes (another mode, a
// restart) does nothing when it arrives: loadToken tells the loads apart.
async function loadFsrsBatch(sessionId, kind) {
  const session = ui.fsrs;
  const loadToken = {};
  Object.assign(session, {
    loadToken,
    status: 'loading',
    sessionId,
    kind,
    direction: 'uk_nl',
    queue: [],
    wordRounds: [],
    waiting: { uk_nl: [], nl_uk: [] },
    lastAnsweredId: null,
    answered: new Set(),
    tally: { again: 0, hard: 0, good: 0 },
    pendingGradePosts: new Set(),
    introducedCount: 0,
    calendarDate: formatTodayInAmsterdam(),
    setWords: [],
    setWordIds: [],
    hardWordIds: new Set(),
    isOfflineSet: false,
    setOpenedAt: null,
    setSize: DEFAULT_SET_SIZE,
    current: null,
    feedback: null,
    dueTomorrow: null,
    round: null,
    strugglingCount: null,
    counts: null,
  });
  renderPractice();
  try {
    const batch = await fetchLiveBatch(sessionId, kind);
    if (session.loadToken !== loadToken) return;
    startFsrsSet({ words: [...batch.reviews, ...batch.new_words], setSize: batch.counts?.set_size });
    session.counts = readBatchCounts(batch);
    session.status = 'ready';
    showNextFsrsWord();
    saveFsrsSnapshot();
    loadSpareWords(sessionId, kind);
  } catch (error) {
    if (session.loadToken !== loadToken) return;
    if (error.offline) {
      // The set kept on the phone continues; without one a set is built from the spare words kept on the phone, and
      // without those the practice waits for the connection (startOfflineNextSet).
      const restored = await restoreFsrsFromSnapshot(kind);
      if (session.loadToken !== loadToken) return;
      if (!restored) await startOfflineNextSet();
    } else if (error.status === 409) {
      session.status = 'unconfigured';
    } else {
      session.status = 'failed';
      notice(error.message || 'Помилка');
    }
  }
  renderPractice();
}

// Starts the next round of a practice holder ({ direction, queue, waiting, lastAnsweredId }) when its queue is empty.
// Returns the direction that started, or null when no round is left.
function startNextRound(holder) {
  const next = planNextRound(holder, holder.lastAnsweredId);
  if (!next) return null;
  Object.assign(holder, next);
  return next.direction;
}

// Shows the first word of the queue. An empty round hands over to the next round (round 2 says so); when no round is
// left, the set is done: the batch is asked again with the same session id for the next set. The session ends only
// when that brings no words.
function showNextFsrsWord() {
  const session = ui.fsrs;
  session.feedback = null;
  if (!session.queue.length && startNextRound(session) === 'nl_uk') {
    session.feedback = { text: formatRoundStart('nl_uk'), ok: true };
  }
  if (session.queue.length) {
    session.current = {
      word: session.queue[0],
      direction: session.direction,
      checked: false,
      grade: null,
      repeat: false,
      schedule: null,
      canOverride: false,
    };
    return;
  }
  session.current = null;
  showRoundSummaryOrRefill();
}

async function showRoundSummaryOrRefill() {
  const session = ui.fsrs;
  const sessionId = session.sessionId;
  const kind = session.kind;
  const loadToken = session.loadToken;
  session.status = 'loading';
  renderPractice();
  await Promise.allSettled([...session.pendingGradePosts]);
  if (!isSameFsrsSession(sessionId, kind, loadToken)) return;
  let round = null;
  let isOffline = false;
  try {
    if (!(await isReadyForLiveRead())) throw api.createOfflineError();
    round = (await api.getRoundSummary(kind)).round;
  } catch (error) {
    isOffline = !!error.offline;     // other errors: no summary, the session goes on
  }
  if (!isSameFsrsSession(sessionId, kind, loadToken)) return;
  // Offline the summary comes from the answers on the phone.
  if (isOffline && session.answered.size > 0) {
    showLocalRoundSummary();
    return;
  }
  if (round?.is_complete && round.finished_in_session_id === sessionId) {
    session.round = round;
    session.status = 'round-done';
    renderPractice();
    return;
  }
  refillFsrsQueue(QUEUE_REFILLED_MESSAGE);
}

function handleRoundNextClick() {
  ui.fsrs.round = null;
  refillFsrsQueue();
}

// «Завершити на сьогодні»: leaves the summary for Вчити. The session stays; opening Практика later plans the next set.
function handleRoundFinishClick() {
  ui.fsrs.round = null;
  ui.fsrs.status = 'idle';
  showTab('learn');
}

function renderRoundSummary() {
  const isLocal = ui.fsrs.round.isLocal === true;
  $('practice-round-next-button').textContent = formatRoundNextLabel(ui.fsrs.kind);
  $('practice-round-hardest').hidden = isLocal;
  $('practice-round-words-box').hidden = isLocal;
  if (isLocal) {
    // Finished offline: only the local tally is known.
    const localRound = ui.fsrs.round;
    $('practice-round-title').textContent = localRound.title;
    renderSummaryItems($('practice-round-stats'), localRound.stats);
    renderRoundDrillButtons(localRound);
    return;
  }
  const view = buildRoundSummaryView(ui.fsrs.round);
  $('practice-round-title').textContent = view.title;
  renderSummaryItems($('practice-round-stats'), view.stats);
  $('practice-round-hardest').textContent = view.hardestText;
  $('practice-round-words-summary').textContent = view.wordsLabel;
  // A new summary starts folded; a re-render of the same one keeps the learner's choice.
  const box = $('practice-round-words-box');
  const roundKey = String(ui.fsrs.round.finished_at);
  if (box.dataset.round !== roundKey) {
    box.dataset.round = roundKey;
    box.open = false;
  }
  $('practice-round-words').innerHTML = view.words.map(word => `
    <li class="practice-round__word">
      <span><strong>${esc(word.dutch)}</strong> — ${esc(word.ukrainian)}</span>
      <span class="difficulty-badge difficulty-badge--${esc(word.difficulty)}">${esc(word.difficultyLabel)}</span>
      <span class="muted practice-round__word-detail">${esc(word.detail)}</span>
    </li>`).join('');
  renderRoundDrillButtons(ui.fsrs.round);
}

async function refillFsrsQueue(continueMessage = '') {
  const session = ui.fsrs;
  const sessionId = session.sessionId;
  const kind = session.kind;
  const loadToken = session.loadToken;
  session.current = null;
  session.status = 'loading';
  renderPractice();
  // The last answer must be stored first: the set is planned from the store.
  await Promise.allSettled([...session.pendingGradePosts]);
  if (!isSameFsrsSession(sessionId, kind, loadToken)) return false;
  let batch;
  try {
    batch = await fetchLiveBatch(sessionId, kind);
  } catch (error) {
    if (!isSameFsrsSession(sessionId, kind, loadToken)) return false;
    if (error.offline) return startOfflineNextSet(continueMessage);
    if (error.status === 409) {
      session.status = 'unconfigured';
    } else {
      session.status = 'failed';
      notice(error.message || 'Помилка');
    }
    renderPractice();
    return false;
  }
  if (!isSameFsrsSession(sessionId, kind, loadToken)) return false;
  // A card answered in this session in a direction never comes back in that direction, even if the batch still lists it.
  startFsrsSet({ words: [...batch.reviews, ...batch.new_words], setSize: batch.counts?.set_size });
  session.counts = readBatchCounts(batch);
  if (!ROUND_DIRECTIONS.some(direction => session.waiting[direction].length)) {
    finishFsrsSession();
    return false;
  }
  session.status = 'ready';
  // The session continues, so its id stays the stored one (finishing replaced it).
  saveSession(sessionId);
  showNextFsrsWord();
  saveFsrsSnapshot();
  loadSpareWords(sessionId, kind);
  // The message says a set was finished, so it shows only when the batch is a new set, not the rest of an open one.
  const isNewSet = batch.counts?.is_set_open !== true;
  if (continueMessage && isNewSet) session.feedback = { text: continueMessage, ok: true };
  renderPractice();
  return true;
}

function finishFsrsSession() {
  const session = ui.fsrs;
  session.current = null;
  session.status = 'done';
  offlineStore.deleteSnapshot(practiceSnapshotKey(session.kind)).catch(() => {});
  saveSession(createSessionId());
  loadDueTomorrow();
  loadStrugglingCount();
  renderPractice();
}

// A deleted word leaves the practice at once, so no session or drill asks for it again. When it is the question on
// screen (the FSRS session, the article drill or the custom drill), the answer typed for it is cleared: Enter
// must not grade the word that replaces it.
function forgetDeletedWord(wordId) {
  const session = ui.fsrs;
  const drill = ui.custom;
  const practice = ui.practice;
  const wasOnScreen = findCurrentPracticeWord()?.id === wordId || drill.current?.word.id === wordId;
  session.queue = session.queue.filter(word => word.id !== wordId);
  session.wordRounds = session.wordRounds.filter(word => word.id !== wordId);
  for (const direction of ROUND_DIRECTIONS) {
    session.waiting[direction] = session.waiting[direction].filter(word => word.id !== wordId);
  }
  if (session.current?.word.id === wordId) showNextFsrsWord();
  // A restart («Ще раз») uses the words that are left; the end keeps counting the words the drill started with.
  drill.words = drill.words.filter(word => word.id !== wordId);
  drill.queue = drill.queue.filter(word => word.id !== wordId);
  drill.wordRounds = drill.wordRounds.filter(word => word.id !== wordId);
  for (const direction of ROUND_DIRECTIONS) {
    drill.waiting[direction] = drill.waiting[direction].filter(word => word.id !== wordId);
  }
  if (drill.current?.word.id === wordId) showNextCustomWord();
  if (practice.mode === 'art' && practice.current?.word.id === wordId) pickArticleQuestion(wordId);
  if (wasOnScreen) $('practice-input').value = '';
  renderPractice();
  if (ui.tab === 'practice') $('practice-input').focus();
}

async function loadDueTomorrow() {
  const sessionId = ui.fsrs.sessionId;
  try {
    const stats = await api.getPracticeStats();
    if (ui.fsrs.sessionId === sessionId) ui.fsrs.dueTomorrow = stats.due_tomorrow;
  } catch (error) {
    notice(error.message || 'Помилка');
  }
  renderPractice();
}

// Enter or the button: check the answer; once checked the button reads "Далі" and moves on.
// Grading: only the FSRS mode posts grades. The custom drill (and its struggling mode) takes the drill branch, which
// posts nothing; the dispatch here, handlePracticeSkipClick and the override listener are pinned by a test.
// The answer field keeps the focus between questions, so the phone keyboard stays open and the page does not jump.
function focusPracticeAnswer() {
  const input = $('practice-input');
  if (!$('practice-form').hidden) input.focus({ preventScroll: true });
}

// While a question is on screen the page header steps aside (more room above the keyboard).
function renderPracticeFocus(isQuestionOnScreen) {
  const isFocused = ui.tab === 'practice' && isQuestionOnScreen;
  $('tab-practice').classList.toggle('practice--focused', isFocused);
  document.body.classList.toggle('is-practice-focused', isFocused);
}

function submitPractice() {
  if (isFsrsMode(ui.practice.mode)) submitFsrsAnswer();
  else if (isCustomPracticeMode()) submitCustomAnswer();
  else submitArticleAnswer();
}

// «Не знаю» is shown in the FSRS mode and in the custom drill; each one reveals the answer its own way.
function handlePracticeSkipClick() {
  if (isCustomPracticeMode()) revealCustomAnswer();
  else revealFsrsAnswer();
}

function submitFsrsAnswer() {
  const session = ui.fsrs;
  const input = $('practice-input');
  if (session.current?.checked) {
    advanceFsrsWord();
    return;
  }
  if (!session.current) return;
  const { current } = session;
  const result = current.direction === 'uk_nl'
    ? gradeTranslationAnswer(current.word, input.value, { words: state.words })
    : gradeReverseTranslationAnswer(current.word, input.value);
  if (!result.counted) {
    if (result.isSameMeaning) showSameMeaningHint(session, result);
    input.focus();
    return;
  }
  answerFsrsWord(result, normalise(input.value));
}

// Another word with the same meaning was typed: the hint is shown, the input is cleared and nothing is graded.
function showSameMeaningHint(practiceState, result) {
  practiceState.feedback = { text: result.message, ok: false };
  $('practice-input').value = '';
  renderPractice();
}

// «Не знаю»: the right answer is shown and the word is graded again. The answer is left out of the request.
function revealFsrsAnswer() {
  const session = ui.fsrs;
  if (!session.current || session.current.checked) return;
  const { word, direction } = session.current;
  answerFsrsWord(direction === 'uk_nl' ? revealTranslationAnswer(word) : revealReverseTranslationAnswer(word),
    undefined);
  // «Не знаю» is hidden once the answer is shown; Enter in the field is «Далі».
  focusPracticeAnswer();
}

// Checks the current word and shows the result. The answer is posted at once, unless the learner may still overrule
// it («Я мав рацію»): then the grade waits for that button or for «Далі» (recordFsrsAnswer).
function answerFsrsWord(result, answer) {
  const session = ui.fsrs;
  const current = session.current;
  current.checked = true;
  current.grade = result.grade;
  current.answer = answer;
  current.canOverride = !!result.canOverride;
  session.feedback = { text: result.message, ok: result.grade === 'good' };
  if (!current.canOverride) recordFsrsAnswer(current);
  renderPractice();
}

// Counts the answer and posts it. Every answer counts in the learning deck, repeats too. The tally counts only the first
// answer to each word in each direction, the one FSRS grades.
function recordFsrsAnswer(current) {
  const session = ui.fsrs;
  const { word, direction, grade } = current;
  const key = answerKey(direction, word.id);
  current.canOverride = false;
  current.repeat = session.answered.has(key);
  // The id and the time belong to the moment of the answer, so a retried post is never counted twice.
  current.clientAnswerId = createSessionId();
  current.answeredAt = Date.now();
  current.setWordIds = session.setWordIds;
  current.offlineSet = session.isOfflineSet;
  current.setOpenedAt = session.setOpenedAt;
  if (grade !== 'good') session.hardWordIds.add(word.id);
  if (!current.repeat) {
    session.answered.add(key);
    session.tally[grade] += 1;
    if (word.state === 'new' && direction === 'uk_nl') session.introducedCount += 1;
  }
  saveFsrsSnapshot();
  current.post = postFsrsGrade(current, current.answer);
  trackPendingPost(session.pendingGradePosts, current.post);
}

// «Я мав рацію» on a wrong round-2 answer: the answer counts as right (good) and is posted now.
function handleOverrideClick() {
  const session = ui.fsrs;
  const current = session.current;
  if (!current?.canOverride || current.post) return;
  current.grade = 'good';
  session.feedback = { text: '✓ Зараховано', ok: true };
  recordFsrsAnswer(current);
  renderPractice();
  focusPracticeAnswer();
}

// The response carries the deck position, which the line under the message shows. Offline (or while older answers wait in
// the outbox) the answer goes to the outbox instead and the word follows the no-schedule path. A failed first answer
// undoes its local count, so the next first answer to the word in this direction posts again; a failed repeat only shows
// the notice.
async function postFsrsGrade(current, answer) {
  const session = ui.fsrs;
  const { sessionId, answered } = session;
  const { word, grade, direction } = current;
  const key = answerKey(direction, word.id);
  // The phone's clock (answered_at) goes only with a queued answer; a direct post gets the server's time.
  const buildBody = isQueued => buildGradePostBody({
    wordId: word.id,
    grade,
    answer,
    sessionId,
    direction,
    clientAnswerId: current.clientAnswerId,
    answeredAt: current.answeredAt,
    setWordIds: current.setWordIds,
    setOpenedAt: current.setOpenedAt,
    isQueued,
    offlineSet: current.offlineSet,
  });
  try {
    if (shouldQueueAnswers()) {
      await queueOfflineAnswer('grade', GRADES_URL, buildBody(true));
      return;
    }
    let schedule;
    try {
      schedule = await api.gradePracticeWord(buildBody(false));
    } catch (error) {
      if (!error.offline) throw error;
      await queueOfflineAnswer('grade', GRADES_URL, buildBody(true));
      return;
    }
    current.schedule = schedule;
    word.deck = schedule.deck;
    if (session.current === current) renderPractice();
    refreshFsrsCounts();
  } catch (error) {
    // A new batch replaces the answered set and the tally, so only the batch that posted is rolled back.
    if (!current.repeat && session.answered === answered) {
      answered.delete(key);
      session.tally[grade] -= 1;
      if (word.state === 'new' && direction === 'uk_nl') session.introducedCount -= 1;
      saveFsrsSnapshot();
      renderPractice();
    }
    notice(error.message || 'Помилка');
  }
}

// The line under the mode («Сьогодні нових», «Залишилось на сьогодні») follows each stored answer: the counts are read
// again from the server, which alone knows them. A read that a newer batch or another mode overtakes changes nothing;
// a failed read keeps the last counts.
async function refreshFsrsCounts() {
  const session = ui.fsrs;
  const loadToken = session.loadToken;
  let stats;
  try {
    stats = await api.getPracticeStats();
  } catch {
    return;
  }
  if (session.loadToken !== loadToken) return;
  session.counts = { introducedToday: stats.introduced_today, reviewOwed: stats.review_owed };
  if (isFsrsMode(ui.practice.mode)) renderPractice();
}

// "Далі": a word still in the round's deck comes back later among the active words (advanceWindowedQueue); a word
// learned in this direction, or a review answered right, leaves the round. The server's answer decides, so the grade
// is awaited first; a held grade («Я мав рацію» not pressed) is posted now.
async function advanceFsrsWord() {
  const session = ui.fsrs;
  const current = session.current;
  if (current.isAdvancing) return;
  current.isAdvancing = true;
  if (!current.post) recordFsrsAnswer(current);
  await current.post;
  // Another mode may be on screen by now: its input is not this word's to clear or focus.
  if (session.current !== current || !isFsrsMode(ui.practice.mode)) return;
  const isStillInSession = current.schedule
    ? current.schedule.deck[current.direction]?.in_deck
    : current.grade !== 'good';
  session.queue = advanceWindowedQueue(session.queue, !isStillInSession, { isShuffled: ui.isShuffleOn });
  session.lastAnsweredId = current.word.id;
  $('practice-input').value = '';
  showNextFsrsWord();
  renderPractice();
  $('practice-input').focus();
}

function submitArticleAnswer() {
  if (ui.practice.current?.checked) advanceArticlePractice();
  else $('article-chip').focus();
}

// Switches the practice to a mode: from the mode select, or a finished screen's button. The FSRS modes load their batch.
function choosePracticeMode(mode) {
  ui.practice.mode = mode;
  if (mode === 'art') pickArticleQuestion();
  $('practice-input').value = '';
  if (mode === 'struggling') startStrugglingDrill('practice');
  else ensureFsrsSession();
  renderPractice();
}

function renderPractice() {
  const mode = ui.practice.mode;
  const isFsrs = isFsrsMode(mode);
  $('practice-mode').value = mode;
  renderExerciseBar();
  // The line under the mode select: today's new words (Нові слова) or the reviews still to do (Запам'ятовування).
  const kindLine = isFsrs ? formatPracticeKindLine(fsrsKindForMode(mode), ui.fsrs.counts) : '';
  $('practice-kind-line').textContent = kindLine;
  $('practice-kind-line').hidden = !kindLine;
  $('practice-progress-hint-button').hidden = !isFsrs;
  if (!isFsrs) setHintOpen($('practice-progress-hint-button'), false);
  $('practice-delete-button').hidden = !findCurrentPracticeWord();
  $('practice-edit-button').hidden = !findEditablePracticeWord();
  // Only the round 2 of the FSRS practice and of the custom drill show «Я мав рацію» (renderFsrsPractice,
  // renderCustomPractice). The drill's own blocks are shown by renderCustomPractice.
  $('practice-override-button').hidden = true;
  $('practice-drill-summary').hidden = true;
  $('practice-custom-note').hidden = true;
  $('practice-progress-bar').hidden = true;      // the FSRS practice and the custom drill show it again
  // The article board replaces the answer field; the other modes show the field and the question again.
  $('practice-input').hidden = mode === 'art';
  $('practice-board').hidden = true;
  $('practice-q').hidden = false;
  // The done screen's note and button belong to the FSRS practice; renderFsrsPractice shows them again.
  $('practice-done-note').hidden = true;
  $('practice-done-action-button').hidden = true;
  if (isFsrs) renderFsrsPractice();
  else if (mode === 'art') renderArticlePractice();
  else renderCustomPractice();
  animateNewPracticeQuestion();
  celebratePracticeSummaries();
  renderPracticeFocus(!$('practice-form').hidden || !$('practice-board').hidden);
}

// The word's example sentence under the result, right or wrong, once the answer is checked. The practice words carry
// no example, so it comes from the word list; a form deck card has none.
function renderPracticeExample(current) {
  const known = current?.checked ? state.words.find(stored => stored.id === current.word.id) : null;
  const dutchText = known?.example_nl || '';
  $('practice-example').hidden = !dutchText;
  $('practice-example-nl').textContent = dutchText;
  $('practice-example-uk').textContent = dutchText ? (known.example_uk || '') : '';
}

// isChecked: the feedback is the result of a checked answer, so the input shows it too (green, or red with a shake).
// A new feedback rises in, and «✓ …» grows a sprout; a re-render of the same feedback leaves it as it is.
let shownPracticeFeedback = null;
// diff: the letter diff of a wrong typed word (plan 3.1), shown with the message when the message is new.
function setPracticeMessage(feedback, isChecked = false, diff = null) {
  const messageElement = $('practice-msg');
  const isNew = feedback !== shownPracticeFeedback;
  shownPracticeFeedback = feedback;
  showInputResult($('practice-input'), isChecked && feedback ? (feedback.ok ? 'right' : 'wrong') : null, isNew);
  if (!isNew) return;
  messageElement.textContent = feedback ? feedback.text : '';
  messageElement.className = 'msg' + (feedback ? (feedback.ok ? ' ok' : ' bad') : '');
  renderPracticeDiff(feedback ? diff : null);
  if (!feedback) return;
  if (feedback.ok && feedback.text.startsWith('✓')) messageElement.prepend(makeSprout());
  replayClass(messageElement, 'msg-enter');
}

// A new question slides in; the same question re-rendered stays still.
let shownPracticeQuestion = '';
function animateNewPracticeQuestion() {
  const question = $('practice-q');
  if (question.textContent === shownPracticeQuestion) return;
  shownPracticeQuestion = question.textContent;
  if (shownPracticeQuestion) replayClass(question, 'question-enter');
}

// The finish screens of the practice tab celebrate when they appear: numbers count up, petals for a good result.
function celebratePracticeSummaries() {
  const round = ui.fsrs.round ?? {};
  const { again, hard, good } = ui.fsrs.tally;
  // A round finished offline has no server counts: the local tally stands in.
  const hasRoundCounts = Number.isFinite(round.answer_count);
  const answers = hasRoundCounts ? round.answer_count : again + hard + good;
  const rightAnswers = hasRoundCounts ? answers - (Number(round.mistake_count) || 0) : good;
  celebrateWhenShown($('practice-round'), {
    petalCount: choosePetalCount(rightAnswers, answers),
    numbers: $('practice-round-stats').querySelectorAll('strong'),
  });
  celebrateWhenShown($('practice-summary'), {
    petalCount: choosePetalCount(good, again + hard + good),
    numbers: $('practice-summary-list').querySelectorAll('strong'),
  });
  const drill = ui.custom;
  const firstTry = (drill.firstTry?.uk_nl ?? 0) + (drill.firstTry?.nl_uk ?? 0);
  celebrateWhenShown($('practice-drill-summary'), {
    petalCount: choosePetalCount(firstTry, (drill.total ?? 0) * 2),
    numbers: [$('practice-drill-result')],
  });
}

function renderArticlePractice() {
  const practice = ui.practice;
  if (!practice.current || !state.words.some(word => word.id === practice.current.word.id)) pickArticleQuestion();
  const current = practice.current;
  const hasQuestion = !!current;
  $('practice-q').textContent = hasQuestion ? '' : 'Немає слів для цього режиму';
  $('practice-q').hidden = hasQuestion;
  $('practice-board').hidden = !hasQuestion;
  $('practice-form').hidden = !hasQuestion || !current.checked;
  if (hasQuestion) {
    renderArticleBoard(current);
    $('practice-btn').textContent = 'Далі';
  }
  $('practice-skip-button').hidden = true;
  $('practice-schedule').textContent = '';
  $('practice-progress').textContent = '';
  $('practice-summary').hidden = true;
  $('practice-round').hidden = true;
  $('practice-meta').hidden = false;
  $('practice-restart-button').hidden = true;
  setPracticeMessage(practice.feedback, !!current?.checked);
  renderPracticeExample(current);
  $('practice-score').textContent = `Правильно: ${practice.score.correct} з ${practice.score.total}`;
}

// ---------- Артикль: два кошики (plan 3.2) ----------
// A word is put into the «de» or «het» basket by a drop of the chip, by a tap on a basket, or with the arrow keys. All
// three play the same animation.
const ARTICLE_BASKETS = ['de', 'het'];
const SPRING_EASING = 'cubic-bezier(.34, 1.56, .64, 1)';   // the motion spring of motion.js and garden.css
const ARTICLE_NEXT_DELAY_MS = 900;   // a right answer moves on by itself after this; «Далі» moves on at once
let articleNextTimer = null;
let articleDrag = null;                          // { pointerId, startX, startY } while the chip is dragged
let articleChipOffset = { x: 0, y: 0 };          // the chip's drag offset from its place
let shownArticleQuestion = null;                 // the question the board shows (an object of ui.practice.current)

function articleBasket(article) {
  return $(`article-basket-${article}`);
}

function articleBasketRects() {
  return Object.fromEntries(ARTICLE_BASKETS.map(article => [article, articleBasket(article).getBoundingClientRect()]));
}

function formatBasketCount(count) {
  return `${count} ${pluralize(count, ['слово', 'слова', 'слів'])}`;
}

// The chip shows the word; the baskets show their counts and the green glow of the right basket once answered.
function renderArticleBoard(current) {
  const chip = $('article-chip');
  if (shownArticleQuestion !== current) {
    shownArticleQuestion = current;
    chip.getAnimations?.().forEach(animation => animation.cancel());
    chip.style.transform = '';
    articleChipOffset = { x: 0, y: 0 };
    chip.textContent = current.word.nl;
    replayClass(chip, 'article-chip--pop');
  }
  // A right answer has flown the chip into its basket; it stays hidden until the next word.
  chip.classList.toggle('article-chip--gone', !!current.checked && current.choice === current.word.article);
  for (const article of ARTICLE_BASKETS) {
    const basket = articleBasket(article);
    basket.classList.toggle('article-basket--right', !!current.checked && current.word.article === article);
    basket.querySelector('.article-basket__count').textContent = formatBasketCount(ui.practice.baskets[article]);
  }
}

function highlightArticleBasket(article) {
  for (const name of ARTICLE_BASKETS) articleBasket(name).classList.toggle('article-basket--over', name === article);
}

// The chip flies into the basket: a right word fades into it; a wrong one goes in and comes back to its place.
function flyChipInto(article, isRight) {
  const chip = $('article-chip');
  const from = articleChipOffset;
  articleChipOffset = { x: 0, y: 0 };
  chip.style.transform = '';
  if (isMotionReduced() || !chip.animate) return;
  const chipRect = chip.getBoundingClientRect();
  const basketRect = articleBasket(article).getBoundingClientRect();
  const dx = (basketRect.left + basketRect.width / 2) - (chipRect.left + chipRect.width / 2);
  const dy = (basketRect.top + basketRect.height / 2) - (chipRect.top + chipRect.height / 2);
  const start = `translate(${from.x}px, ${from.y}px)`;
  if (isRight) {
    chip.animate([{ transform: start, opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0 }],
      { duration: 420, easing: 'ease-in', fill: 'forwards' });
  } else {
    chip.animate([
      { transform: start },
      { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px)`, offset: 0.45 },
      { transform: 'translate(0px, 0px)' },
    ], { duration: 520, easing: SPRING_EASING });
  }
}

// Released outside the baskets: the chip springs back to its place.
function springBackArticleChip() {
  const chip = $('article-chip');
  const from = articleChipOffset;
  articleChipOffset = { x: 0, y: 0 };
  chip.style.transform = '';
  if ((!from.x && !from.y) || isMotionReduced() || !chip.animate) return;
  chip.animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: 'translate(0px, 0px)' }],
    { duration: 420, easing: SPRING_EASING });
}

// The one answer to the word on the board: article is 'de' or 'het'.
function answerArticle(article) {
  const practice = ui.practice;
  const current = practice.current;
  if (!current || current.checked) return;
  const { word } = current;
  const result = checkAnswer(word, article, 'art');
  current.checked = true;
  current.choice = article;
  practice.feedback = { text: result.message, ok: result.correct };
  practice.score.total += 1;
  if (result.correct) {
    practice.score.correct += 1;
    practice.baskets[article] += 1;
  }
  flyChipInto(article, result.correct);
  renderPractice();
  const basket = articleBasket(article);
  if (result.correct) {
    replayClass(basket, 'article-basket--pulse');
    replayClass(basket.querySelector('.article-basket__count'), 'article-basket__count--bump');
  } else {
    replayClass(basket, 'article-basket--shake');
    $('practice-btn').focus();
  }
  act(() => api.recordResult(word.id, { correct: result.correct, mode: 'article', answer: article }), ['words']);
  clearTimeout(articleNextTimer);
  articleNextTimer = null;
  if (result.correct) {
    articleNextTimer = setTimeout(() => {
      if (ui.practice.mode === 'art' && ui.practice.current === current) advanceArticlePractice();
    }, ARTICLE_NEXT_DELAY_MS);
  }
}

// «Далі», or the automatic move after a right answer: the next word pops in.
function advanceArticlePractice() {
  clearTimeout(articleNextTimer);
  articleNextTimer = null;
  pickArticleQuestion();
  renderPractice();
  if (ui.tab === 'practice') $('article-chip').focus();
}

function bindArticleBoard() {
  const chip = $('article-chip');
  chip.addEventListener('pointerdown', event => {
    const current = ui.practice.current;
    if (event.button > 0 || !current || current.checked) return;
    articleDrag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
    chip.setPointerCapture?.(event.pointerId);
    chip.classList.add('article-chip--dragging');
    chip.getAnimations?.().forEach(animation => animation.cancel());
  });
  chip.addEventListener('pointermove', event => {
    if (!articleDrag || event.pointerId !== articleDrag.pointerId) return;
    articleChipOffset = { x: event.clientX - articleDrag.startX, y: event.clientY - articleDrag.startY };
    chip.style.transform = `translate(${articleChipOffset.x}px, ${articleChipOffset.y}px)`;
    highlightArticleBasket(findBasketAt({ x: event.clientX, y: event.clientY }, articleBasketRects()));
  });
  const endDrag = (event, isCancelled) => {
    if (!articleDrag || event.pointerId !== articleDrag.pointerId) return;
    articleDrag = null;
    chip.classList.remove('article-chip--dragging');
    highlightArticleBasket(null);
    const target = isCancelled ? null : findBasketAt({ x: event.clientX, y: event.clientY }, articleBasketRects());
    if (target) answerArticle(target);
    else springBackArticleChip();
  };
  chip.addEventListener('pointerup', event => endDrag(event, false));
  chip.addEventListener('pointercancel', event => endDrag(event, true));
  chip.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    answerArticle(event.key === 'ArrowLeft' ? 'de' : 'het');
  });
  for (const article of ARTICLE_BASKETS) {
    articleBasket(article).addEventListener('click', () => answerArticle(article));
  }
}

// ---------- Де саме помилка (plan 3.1) ----------
function buildLetterRow(label, letters) {
  const row = document.createElement('div');
  row.className = 'letter-diff__row';
  const name = document.createElement('span');
  name.className = 'letter-diff__label muted';
  name.textContent = label;
  const holder = document.createElement('span');
  holder.className = 'letter-diff__letters';
  letters.forEach((letter, index) => {
    const span = document.createElement('span');
    span.className = letter.className ? `letter ${letter.className}` : 'letter';
    span.style.setProperty('--delay', `${index * 70}ms`);
    span.textContent = letter.char;
    holder.append(span);
  });
  row.append(name, holder);
  return row;
}

// Two rows: «Ти написав» (wrong and extra letters struck through) and «Правильно» (wrong and missing letters drop in).
function renderPracticeDiff(diff) {
  const holder = $('practice-diff');
  holder.replaceChildren();
  holder.hidden = !diff;
  if (!diff) return;
  const typed = diff.filter(entry => entry.typed !== undefined).map(entry => ({
    char: entry.typed,
    className: entry.kind === 'wrong' || entry.kind === 'extra' ? 'letter--bad' : '',
  }));
  const right = diff.filter(entry => entry.right !== undefined).map(entry => ({
    char: entry.right,
    className: entry.kind === 'wrong' || entry.kind === 'missing' ? 'letter--fix' : '',
  }));
  holder.append(buildLetterRow('Ти написав', typed), buildLetterRow('Правильно', right));
  replayClass(holder, 'diff-enter');
}

// The line under the practice message, from the grade response: the right answers still needed in the session, a
// direction or the word learned, or a review answered right.
function formatScheduleLine(current) {
  if (!current?.checked || !current.schedule) return '';
  const { schedule } = current;
  // In round 1 a word whose round 2 is still to come in this set is not finished yet, whatever its review date.
  const isOtherRoundLeft = current.direction === 'uk_nl' && !!current.word.directions_left?.includes('nl_uk');
  return buildDeckLine({
    direction: current.direction, deck: schedule.deck, intervalDays: schedule.interval_days, isOtherRoundLeft,
  });
}

// The question on screen: the Ukrainian in round 1, the Dutch with its article in round 2.
function formatFsrsQuestion(session, current) {
  return session.direction === 'uk_nl' ? current.word.uk : formatDutchWithArticle(current.word);
}

function renderFsrsPractice() {
  const session = ui.fsrs;
  const current = session.current;
  const isReady = session.status === 'ready' && !!current;
  // A finished practice has its own screen: the Нові слова and Запам'ятовування texts, with their button.
  const doneScreen = session.status === 'done'
    ? buildFsrsDoneScreen({ kind: session.kind, dueTomorrow: session.dueTomorrow })
    : null;
  const questionByStatus = {
    idle: '',
    loading: 'Завантаження…',
    ready: isReady ? formatFsrsQuestion(session, current) : '',
    done: doneScreen?.question ?? '',
    'round-done': '',
    unconfigured: 'Практика FSRS ще не налаштована',
    failed: 'Не вдалося завантажити слова',
    offline: OFFLINE_PRACTICE_MESSAGE,
  };
  $('practice-q').textContent = questionByStatus[session.status];
  const doneAction = doneScreen?.action ?? null;
  $('practice-done-note').textContent = doneScreen?.note ?? '';
  $('practice-done-note').hidden = !doneScreen?.note;
  $('practice-done-action-button').hidden = !doneAction;
  if (doneAction) {
    $('practice-done-action-button').textContent = doneAction.label;
    $('practice-done-action-button').dataset.mode = doneAction.mode;
  }
  $('practice-form').hidden = !isReady;
  $('practice-skip-button').hidden = !isReady || current.checked;
  $('practice-override-button').hidden = !isReady || !current.canOverride;
  if (isReady) {
    $('practice-btn').textContent = current.checked ? 'Далі' : 'Перевірити';
    $('practice-input').placeholder = session.direction === 'uk_nl' ? 'нідерландською' : 'українською';
  }
  $('practice-progress').textContent = isReady
    ? formatRoundProgress({ direction: session.direction, queueLength: session.queue.length })
    : '';
  renderPracticeProgressBar(session, isReady);
  $('practice-schedule').textContent = formatScheduleLine(current);
  $('practice-score').textContent = '';
  $('practice-summary').hidden = session.status !== 'done';
  $('practice-restart-button').hidden = session.status !== 'done' && session.status !== 'failed';
  const strugglingButton = $('practice-struggling-button');
  // The Запам'ятовування done screen has its own «Важкі слова» button.
  strugglingButton.hidden = session.status !== 'done' || !session.strugglingCount || session.kind === 'review';
  if (session.strugglingCount) strugglingButton.textContent = formatStrugglingDrillButton(session.strugglingCount);
  const fsrsDiff = isReady && current.checked && current.direction === 'uk_nl' && current.grade !== 'good'
    ? buildAnswerLetterDiff(current.word, current.answer ?? '') : null;
  setPracticeMessage(session.feedback, isReady && current.checked, fsrsDiff);
  renderPracticeExample(isReady ? current : null);
  if (session.status === 'done') renderPracticeSummary();
  const isRoundDone = session.status === 'round-done';
  $('practice-round').hidden = !isRoundDone;
  $('practice-q').hidden = isRoundDone;
  $('practice-meta').hidden = isRoundDone;
  if (isRoundDone) renderRoundSummary();
}

// The two-layer bar above the question: the set's (or drill's) learned words, the progress of the words in play, and
// the three counts under it. holder: ui.fsrs or the custom drill ({ wordRounds, direction, queue, waiting }).
function renderPracticeProgressBar(holder, isReady) {
  const bar = $('practice-progress-bar');
  bar.hidden = !isReady;
  if (!isReady) return;
  const progress = buildSetProgress(holder);
  bar.setAttribute('aria-valuenow', String(progress.learnedPercent));
  bar.setAttribute('aria-valuetext', formatSetProgressLabel(progress));
  // A layer at 0 is hidden, so the gap between the layers shows only when both have a share.
  for (const [layer, percent] of [['learned', progress.learnedPercent], ['learning', progress.learningPercent]]) {
    const fill = $(`practice-progress-${layer}`);
    fill.hidden = percent === 0;
    fill.style.width = `${percent}%`;
  }
  $('practice-progress-learned-count').textContent = `Вивчено ${progress.learned}`;
  $('practice-progress-learning-count').textContent = `Вчимо ${progress.learning}`;
  $('practice-progress-waiting-count').textContent = `Чекають ${progress.waiting}`;
}

function renderPracticeSummary() {
  const session = ui.fsrs;
  const items = [
    ['Знову', session.tally.again],
    ['Важко', session.tally.hard],
    ['Добре', session.tally.good],
    ['Нових слів', session.introducedCount],
    // Запам'ятовування says it in its done note.
    ...(session.kind === 'review' ? [] : [['Завтра повторити', session.dueTomorrow ?? '…']]),
  ];
  renderSummaryItems($('practice-summary-list'), items);
}

// «Label: value» rows of a summary. The same rows are updated in place, so a count-up running on them goes on.
function renderSummaryItems(list, items) {
  const rows = [...list.children];
  const isSameRows = rows.length === items.length && items.every(([label], index) => rows[index].dataset.label === String(label));
  if (!isSameRows) {
    list.innerHTML = items.map(([label, value]) => `<li class="practice-summary__item" data-label="${esc(label)}">`
      + `${esc(label)}: <strong data-value="${esc(value)}">${esc(value)}</strong></li>`).join('');
    return;
  }
  items.forEach(([, value], index) => {
    const strong = rows[index].querySelector('strong');
    if (strong.dataset.value === String(value)) return;
    stopCountUp([strong]);
    strong.dataset.value = String(value);
    strong.textContent = String(value);
  });
}

// The FSRS summary's count of the drill's words, read fresh each time the summary shows. A failed read leaves the
// button hidden; the drill reports its own errors.
async function loadStrugglingCount() {
  const sessionId = ui.fsrs.sessionId;
  ui.fsrs.strugglingCount = null;
  try {
    const listing = await api.getStrugglingWords();
    if (ui.fsrs.sessionId === sessionId) ui.fsrs.strugglingCount = listing.count;
  } catch { /* the button stays hidden */ }
  renderPractice();
}

// ----- offline practice (docs/OFFLINE_ARCHITECTURE.md §3.4) -----

// Starts a set from its words: remembers them (and their ids for set_word_ids) and splits them into the two rounds. A card
// answered in this session in a direction never comes back in that direction, even if the set lists it.
function startFsrsSet({ words, isOfflineSet = false, setSize, setOpenedAt = Date.now() }) {
  const session = ui.fsrs;
  session.setWords = words;
  session.setWordIds = buildSetWordIds(words);
  session.isOfflineSet = isOfflineSet;
  session.setOpenedAt = setOpenedAt;
  if (setSize) session.setSize = setSize;
  session.waiting = splitIntoRounds({
    reviews: words.filter(word => word.state !== 'new'),
    newCards: words.filter(word => word.state === 'new'),
    answered: session.answered,
    order: orderWords,
  });
  session.wordRounds = countWordRounds({ waiting: session.waiting });
}

async function fetchLiveBatch(sessionId, kind) {
  if (!(await isReadyForLiveRead())) throw api.createOfflineError();
  return api.getPracticeBatch(sessionId, { kind });
}

// The offline snapshots kept before the two practices: the old set was the Нові слова set, so its snapshot becomes the
// new kind's (the existing one wins), and the old spare words are dropped (they are asked again online).
// The move started at boot; the first offline restore waits for it, so it finds the moved snapshot.
let legacySnapshotsMoved = Promise.resolve();

async function moveLegacyPracticeSnapshots() {
  try {
    const legacy = await offlineStore.loadSnapshot('practice');
    if (legacy && !(await offlineStore.loadSnapshot(practiceSnapshotKey('new')))) {
      await offlineStore.saveSnapshot(practiceSnapshotKey('new'), legacy);
    }
    if (legacy) await offlineStore.deleteSnapshot('practice');
    await offlineStore.deleteSnapshot('spare');
  } catch { /* storage unavailable: the snapshots stay as they are */ }
}

function saveFsrsSnapshot() {
  const session = ui.fsrs;
  if (!session.sessionId || !session.setWords.length) return;
  offlineStore.saveSnapshot(practiceSnapshotKey(session.kind), {
    sessionId: session.sessionId,
    calendarDate: session.calendarDate,
    words: session.setWords,
    answeredKeys: [...session.answered],
    tally: { ...session.tally },
    introducedCount: session.introducedCount,
    hardWordIds: [...session.hardWordIds],
    offlineSet: session.isOfflineSet,
    setOpenedAt: session.setOpenedAt,
    setSize: session.setSize,
    counts: session.counts,
  }).catch(() => {});
}

async function loadSpareWords(sessionId, kind) {
  if (isDeviceOffline()) return;
  try {
    const { words } = await api.getSpareWords(sessionId, kind);
    await offlineStore.saveSnapshot(spareSnapshotKey(kind), { words, calendarDate: formatTodayInAmsterdam(), sessionId });
  } catch { /* the spare words stay as they were */ }
}

async function restoreFsrsFromSnapshot(kind) {
  const session = ui.fsrs;
  let snapshot = null;
  await legacySnapshotsMoved;
  try { snapshot = await offlineStore.loadSnapshot(practiceSnapshotKey(kind)); } catch { /* none */ }
  const calendarDate = formatTodayInAmsterdam();
  const restored = restorePracticeSnapshot({ snapshot, calendarDate });
  if (!restored) return false;
  // The stored session id may be gone (the phone closed the page); the set's own session continues.
  saveSession(restored.sessionId);
  Object.assign(session, {
    sessionId: restored.sessionId,
    kind,
    calendarDate,
    answered: restored.answered,
    tally: restored.tally,
    introducedCount: restored.introducedCount,
    hardWordIds: restored.hardWordIds,
    counts: snapshot.counts ?? null,
  });
  // A set restored from the phone's snapshot sends its ids (and when the phone opened it) with its grades, like an offline set.
  startFsrsSet({
    words: restored.allWords,
    isOfflineSet: true,
    setSize: restored.setSize,
    setOpenedAt: restored.setOpenedAt || Date.now(),
  });
  session.status = 'ready';
  showNextFsrsWord();
  return true;
}

// Offline: a set from the words still being learned and the spare words kept on the phone (readUsableSpareWords). With
// no words, the practice waits for the connection; but a fresh Запам'ятовування whose spare words, saved today, are
// empty has nothing owed today, so it shows that instead.
async function startOfflineNextSet(continueMessage = '') {
  const session = ui.fsrs;
  const sessionId = session.sessionId;
  const kind = session.kind;
  const loadToken = session.loadToken;
  let spareSnapshot = null;
  try { spareSnapshot = await offlineStore.loadSnapshot(spareSnapshotKey(kind)); } catch { /* none */ }
  if (!isSameFsrsSession(sessionId, kind, loadToken)) return false;
  const spare = readUsableSpareWords({ snapshot: spareSnapshot, calendarDate: formatTodayInAmsterdam() });
  const words = buildOfflineSet({
    stillLearning: session.setWords.filter(word => session.hardWordIds.has(word.id)),
    spare,
    setSize: session.setSize,
  });
  if (!words.length) {
    const isNothingOwedToday = kind === 'review' && !session.setWords.length
      && spareSnapshot?.calendarDate === formatTodayInAmsterdam();
    session.status = isNothingOwedToday ? 'done' : 'offline';
    renderPractice();
    return false;
  }
  // The words are asked again in both directions; the spare words used here are not offered a second time.
  for (const word of words) {
    session.hardWordIds.delete(word.id);
    for (const direction of ROUND_DIRECTIONS) session.answered.delete(answerKey(direction, word.id));
  }
  const usedIds = new Set(words.map(word => word.id));
  if (spareSnapshot) {
    offlineStore.saveSnapshot(spareSnapshotKey(kind), { ...spareSnapshot, words: spare.filter(word => !usedIds.has(word.id)) })
      .catch(() => {});
  }
  startFsrsSet({ words, isOfflineSet: true });
  session.status = 'ready';
  showNextFsrsWord();
  if (continueMessage) session.feedback = { text: continueMessage, ok: true };
  saveFsrsSnapshot();
  renderPractice();
  return true;
}

function showLocalRoundSummary() {
  const session = ui.fsrs;
  session.round = {
    ...buildLocalRoundSummary({
      tally: session.tally,
      introducedCount: session.introducedCount,
      hardWords: session.setWords.filter(word => session.hardWordIds.has(word.id)),
    }),
    // The whole set, for the repeat button: the summary keeps only the hard words.
    allWords: session.setWords,
  };
  session.status = 'round-done';
  renderPractice();
}

// ---------- 3b · Custom drill (Важкі слова, round-summary drills, decks) ----------

// Practice without a schedule (docs/CUSTOM_PRACTICE_ARCHITECTURE.md §1). The drill grades the typed answers with the
// same checks as the daily practice, but nothing is graded: no grade, no deck answer, no review log. Each checked answer
// goes to the drill log (postDrillAnswer), which only the statistics read. The other API calls in this section are the
// reads of the struggling-words list and of the drill words; a test checks that.
//
// One drill run is one object (createCustomDrill). status: idle | loading | ready | done | empty | unconfigured | failed.
// title: the name in the progress line. words: the drill's words as given (the «Ще раз» button uses them again).
// source: what the drill log calls it (round | deck | struggling | custom, see findDrillSource). returnTo: { name, onBack }, see resolveReturnTo. direction, queue, waiting, lastAnsweredId: the two rounds, planned by
// planCustomDrill and planNextRound. answered: answerKey of each word's first check; firstTry: words right at their
// first check, per direction. current: { word, direction, checked, grade, canOverride } of the word on screen.
const STRUGGLING_DRILL_TITLE = 'Важкі слова';

function createCustomDrill(status) {
  return {
    status,
    mode: 'custom',                  // the practice mode select shows while it runs: custom | struggling
    title: '',
    formDeck: null,                  // a form deck (FORM_DECKS) when the drill asks word forms, not dictionary words
    source: 'custom',
    words: [],
    returnTo: { name: 'practice', onBack: null },
    total: 0,
    direction: 'uk_nl',
    queue: [],
    waiting: { uk_nl: [], nl_uk: [] },
    wordRounds: [],
    lastAnsweredId: null,
    answered: new Set(),
    firstTry: { uk_nl: 0, nl_uk: 0 },
    current: null,
    feedback: null,
    deckSets: null,                  // a deck practised in sets: { name, sets (arrays of words), index }, see practiceDeck
  };
}

// The return target: a name ('round-summary' | 'practice' | 'decks' | 'learn') or { name, onBack } where onBack goes back itself.
function resolveReturnTo(returnTo) {
  if (typeof returnTo === 'string') return { name: returnTo, onBack: null };
  return { name: returnTo?.name ?? 'practice', onBack: returnTo?.onBack ?? null };
}

// The drill log's name for a drill: the Важкі слова drill, a deck, a round-summary drill, or any other.
function findDrillSource({ mode, returnTo }) {
  if (mode === 'struggling') return 'struggling';
  if (returnTo.name === 'decks') return 'deck';
  if (returnTo.name === 'round-summary') return 'round';
  return 'custom';
}

function isCustomPracticeMode() {
  return ui.practice.mode === 'custom' || ui.practice.mode === 'struggling';
}

// Starts a custom drill with these practice words (id, uk, nl, article, …) and shows it on the Практика tab.
// title: the name in the progress line. returnTo: where «Назад» goes at the end: 'round-summary' | 'practice' | 'decks'
// | 'learn' (Вчити: the drill was started there or from Головна), or { name, onBack }. source: the drill log's name
// when it is not the one findDrillSource gives (a deck drill from Вчити). The 'decks' name shows the Колоди tab
// (it must be in TABS) unless onBack is given.
// mode: the practice mode select value while it runs ('custom', or 'struggling' for the Важкі слова drill).
// Callers check that the learner is still on the tab they started from before calling it.
// deckSets: { name, sets, index } when the drill is one set of a deck (practiceDeck); the end offers the next set.
function startCustomDrill({
  title, words, returnTo = 'practice', mode = 'custom', formDeck = null, source = null, deckSets = null,
}) {
  const drill = createCustomDrill(words.length ? 'ready' : 'empty');
  const resolvedReturnTo = resolveReturnTo(returnTo);
  Object.assign(drill, {
    mode,
    title,
    formDeck,
    source: source ?? findDrillSource({ mode, returnTo: resolvedReturnTo }),
    words: [...words],
    returnTo: resolvedReturnTo,
    total: words.length,
    deckSets,
    ...planCustomDrill(words, orderWords),
  });
  drill.wordRounds = countWordRounds({ queue: drill.queue, waiting: drill.waiting });
  ui.custom = drill;
  ui.practice.mode = mode;
  $('practice-input').value = '';
  showTab('practice');
  if (words.length) showNextCustomWord();
  renderPractice();
}

// «Ще раз»: the same words in a new order.
function restartCustomDrill() {
  const { title, words, returnTo, mode, formDeck, source, deckSets } = ui.custom;
  startCustomDrill({ title, words, returnTo, mode, formDeck, source, deckSets });
}

// The set after this one of a deck practised in sets, or null at the last set and for any other drill.
function findNextDeckSet(drill) {
  const deckSets = drill.deckSets;
  if (!deckSets || deckSets.index + 1 >= deckSets.sets.length) return null;
  return { ...deckSets, index: deckSets.index + 1 };
}

// Starts one set of a deck: its words, titled with the set's number.
function startDeckSet(deckSets, { returnTo, source }) {
  const before = deckSets.before ?? 0;
  const title = formatDeckSetTitle({
    name: deckSets.name, index: deckSets.index + before, count: deckSets.sets.length + before,
  });
  startCustomDrill({ title, words: deckSets.sets[deckSets.index], returnTo, source, deckSets });
}

// «Наступні 10»: the next set of the deck, back where this one returns to.
function startNextDeckSet() {
  const next = findNextDeckSet(ui.custom);
  if (!next) return;
  startDeckSet(next, { returnTo: ui.custom.returnTo, source: ui.custom.source });
  focusPracticeAnswer();
}

// «Назад»: back to where the drill started. The FSRS session keeps its state, so a round summary (round-done) or the
// session summary shows again. Every target but onBack puts the daily practice back in the mode select.
function leaveCustomDrill() {
  const { name, onBack } = ui.custom.returnTo;
  ui.custom = createCustomDrill('idle');
  if (onBack) {
    onBack();
    return;
  }
  ui.practice.mode = fsrsModeForKind(ui.fsrs.kind);
  if (name === 'decks') {
    showTab('decks');
    return;
  }
  if (name === 'learn') {
    showTab('learn');
    window.scrollTo(0, ui.learnScrollY);
    return;
  }
  showTab('practice');
  renderPractice();
}

// Shows the front word of the queue. An empty round hands over to round 2 (its start says so); when no round is left,
// the drill is done.
function showNextCustomWord() {
  const drill = ui.custom;
  drill.feedback = null;
  if (!drill.queue.length && startNextRound(drill) === 'nl_uk') {
    const text = drill.formDeck ? formatFormRoundStart(drill.formDeck, 'nl_uk') : formatRoundStart('nl_uk');
    drill.feedback = { text, ok: true };
  }
  if (drill.queue.length) {
    drill.current = { word: drill.queue[0], direction: drill.direction, checked: false, grade: null, canOverride: false };
    drill.status = 'ready';
    return;
  }
  drill.current = null;
  drill.status = 'done';
  saveDeckSetDone(drill.deckSets);
}

// Enter or the button: check the typed answer; once checked the button reads "Далі" and moves on.
function submitCustomAnswer() {
  const drill = ui.custom;
  const input = $('practice-input');
  if (drill.current?.checked) {
    advanceCustomWord();
    return;
  }
  if (!drill.current) return;
  const { word, direction } = drill.current;
  if (drill.formDeck) {
    const formResult = gradeFormAnswer(word, direction, input.value);
    if (!formResult.counted) {
      setPracticeMessage({ text: formResult.message, ok: false });
      input.focus();
      return;
    }
    answerCustomWord(formResult);
    return;
  }
  const result = direction === 'uk_nl'
    ? gradeTranslationAnswer(word, input.value, { words: state.words })
    : gradeReverseTranslationAnswer(word, input.value);
  if (!result.counted) {
    if (result.isSameMeaning) showSameMeaningHint(drill, result);
    input.focus();
    return;
  }
  drill.current.typed = input.value;
  answerCustomWord(result);
}

// «Не знаю»: the right answer is shown; the word is not right, so it comes back later. Logged as wrong at «Далі».
function revealCustomAnswer() {
  const drill = ui.custom;
  if (!drill.current || drill.current.checked) return;
  const { word, direction } = drill.current;
  if (drill.formDeck) answerCustomWord(revealFormAnswer(word, direction));
  else answerCustomWord(direction === 'uk_nl' ? revealTranslationAnswer(word) : revealReverseTranslationAnswer(word));
  focusPracticeAnswer();
}

// Checks the word on screen. A wrong round-2 answer can still be overruled («Я мав рацію») until «Далі».
function answerCustomWord(result) {
  const drill = ui.custom;
  Object.assign(drill.current, { checked: true, grade: result.grade, canOverride: !!result.canOverride });
  drill.feedback = { text: result.message, ok: result.grade === 'good' };
  renderPractice();
}

// «Я мав рацію»: the wrong round-2 answer counts as right, in this drill only.
function overrideCustomAnswer() {
  const drill = ui.custom;
  if (!drill.current?.canOverride) return;
  drill.current.grade = 'good';
  drill.current.canOverride = false;
  drill.feedback = { text: '✓ Зараховано', ok: true };
  renderPractice();
  focusPracticeAnswer();
}

// «Далі»: a word right on its check leaves the round; any other word comes back later among the active words. The first
// check of each word in each direction is the one that counts toward «правильно з першого разу». Every check is logged
// here, after a possible «Я мав рацію».
function advanceCustomWord() {
  const drill = ui.custom;
  const { current } = drill;
  // The cards of a form deck are not dictionary words: the drill log has no word for them.
  if (!drill.formDeck) logDrillAnswer(drill, current, $('practice-input').value);
  const key = answerKey(current.direction, current.word.id);
  if (!drill.answered.has(key)) {
    drill.answered.add(key);
    if (current.grade === 'good') drill.firstTry[current.direction] += 1;
  }
  drill.queue = advanceDrillQueue(drill.queue, current.grade, { isShuffled: ui.isShuffleOn });
  drill.lastAnsweredId = current.word.id;
  $('practice-input').value = '';
  showNextCustomWord();
  renderPractice();
  $('practice-input').focus();
}

// Posts one checked answer to the drill log, for the statistics. Offline (or behind older queued answers) it goes to the
// outbox, with the time of the answer. Any other failure (a word deleted meanwhile) is not retried and never stops the
// drill: the statistics only miss that answer.
function logDrillAnswer(drill, current, answerText) {
  const body = {
    word_id: current.word.id,
    direction: current.direction,
    is_correct: current.grade === 'good',
    answer: answerText.trim().slice(0, 500),
    source: drill.source,
    client_answer_id: createSessionId(),
  };
  // The time of the answer goes only with a queued answer; a direct post gets the server's time.
  const queued = { ...body, answered_at: Date.now() };
  if (shouldQueueAnswers()) {
    queueOfflineAnswer('drill', DRILL_ANSWERS_URL, queued).catch(() => {});
    return;
  }
  api.postDrillAnswer(body).catch(error => {
    if (error.offline) queueOfflineAnswer('drill', DRILL_ANSWERS_URL, queued).catch(() => {});
  });
}

// The question on screen: the Ukrainian in round 1, the Dutch with its article in round 2.
function formatCustomQuestion(drill) {
  const { word, direction } = drill.current;
  if (drill.formDeck) return formatFormQuestion(word, direction);
  return direction === 'uk_nl' ? word.uk : formatDutchWithArticle(word);
}

function renderCustomPractice() {
  const drill = ui.custom;
  const current = drill.current;
  const isReady = drill.status === 'ready' && !!current;
  const questionByStatus = {
    idle: '',
    loading: 'Завантаження…',
    ready: isReady ? formatCustomQuestion(drill) : '',
    done: '',
    empty: 'Слів для тренування немає.',
    unconfigured: 'Практика FSRS ще не налаштована',
    failed: 'Не вдалося завантажити слова',
  };
  $('practice-q').textContent = questionByStatus[drill.status];
  $('practice-form').hidden = !isReady;
  $('practice-skip-button').hidden = !isReady || current.checked;
  $('practice-override-button').hidden = !isReady || !current.canOverride;
  if (isReady) {
    $('practice-btn').textContent = current.checked ? 'Далі' : 'Перевірити';
    $('practice-input').placeholder = drill.formDeck ? FORM_DRILL_PLACEHOLDER
      : drill.direction === 'uk_nl' ? 'нідерландською' : 'українською';
  }
  const progress = { title: drill.title, direction: drill.direction, queueLength: drill.queue.length };
  $('practice-progress').textContent = !isReady ? ''
    : drill.formDeck ? formatFormDrillProgress({ ...progress, deck: drill.formDeck }) : formatCustomDrillProgress(progress);
  renderPracticeProgressBar(drill, isReady);
  $('practice-custom-note').hidden = !isReady;
  $('practice-schedule').textContent = '';
  $('practice-score').textContent = '';
  $('practice-summary').hidden = true;
  $('practice-round').hidden = true;
  $('practice-q').hidden = false;
  $('practice-meta').hidden = false;
  $('practice-restart-button').hidden = true;
  const drillDiff = isReady && current.checked && !drill.formDeck && current.direction === 'uk_nl' && current.grade !== 'good'
    ? buildAnswerLetterDiff(current.word, current.typed ?? '') : null;
  setPracticeMessage(drill.feedback, isReady && current.checked, drillDiff);
  renderPracticeExample(isReady && !drill.formDeck ? current : null);
  $('practice-drill-summary').hidden = drill.status !== 'done';
  if (drill.status === 'done') renderCustomEnd();
}

// The end of the drill: the first-check counts per direction, and the note that the schedule did not change.
function renderCustomEnd() {
  const drill = ui.custom;
  const end = drill.formDeck
    ? buildFormDrillEnd({ deck: drill.formDeck, firstTry: drill.firstTry, total: drill.total })
    : buildCustomDrillEnd({ firstTry: drill.firstTry, total: drill.total });
  $('practice-drill-result').textContent = end.resultText;
  $('practice-drill-note').textContent = end.noteText;
  // A deck in sets: the next set is the main action, «Ще раз» repeats this one.
  const next = findNextDeckSet(drill);
  const nextButton = $('practice-drill-next-button');
  nextButton.hidden = !next;
  if (next) {
    nextButton.textContent = formatDeckSetNextButton({
      nextIndex: next.index + (next.before ?? 0), count: next.sets.length + (next.before ?? 0),
      nextSize: next.sets[next.index].length,
    });
  }
  $('practice-drill-again-button').classList.toggle('primary', !next);
}

// The FSRS summary's button: the mode select moves to the drill and the drill starts. «Назад» returns to Практика.
function handleStrugglingButtonClick() {
  ui.practice.mode = 'struggling';
  startStrugglingDrill('practice');
}

// Reads the words whose latest graded answer was wrong or hard, then drills them as a custom drill titled «Важкі слова».
// Nothing is posted: the schedule does not change. returnTo: 'learn' from Вчити or Головна, else 'practice'.
async function startStrugglingDrill(returnTo = 'practice') {
  const loading = createCustomDrill('loading');
  loading.title = STRUGGLING_DRILL_TITLE;
  loading.mode = 'struggling';
  ui.custom = loading;
  ui.practice.mode = 'struggling';
  $('practice-input').value = '';
  renderPractice();
  let listing;
  try {
    listing = await api.getStrugglingWords();
  } catch (error) {
    if (ui.custom !== loading) return;
    if (error.status === 409) {
      loading.status = 'unconfigured';
    } else {
      loading.status = 'failed';
      notice(error.message || 'Помилка');
    }
    renderPractice();
    return;
  }
  if (ui.custom !== loading) return;
  // The learner went to another tab meanwhile: the drill is dropped, and the tab is not pulled back.
  if (ui.tab !== 'practice') {
    ui.custom = createCustomDrill('idle');
    return;
  }
  // An empty list still starts with the struggling mode on screen, so the select names the drill.
  startCustomDrill({ title: STRUGGLING_DRILL_TITLE, words: listing.words, returnTo, mode: 'struggling' });
}

// The round summary's drill buttons (buildRoundDrillButtons): the rendering shows the counts and hides a button with
// no words, and the whole row when both are hidden.
const ROUND_DRILL_BUTTON_IDS = {
  hard: 'practice-round-hard-button',
  'hard-medium': 'practice-round-hard-medium-button',
  all: 'practice-round-repeat-button',
};

// The words of a round's set. A round finished offline keeps only its hard words in round.words, so its whole set
// (allWords, set by showLocalRoundSummary) is the one the repeat button drills.
function roundSetWords(round) {
  return round.isLocal ? round.allWords : round.words;
}

// Every drill button of a round summary: the difficulty drills, then the repeat of the whole set.
function buildRoundButtons(round) {
  return [...buildRoundDrillButtons(round.words), buildRoundRepeatButton(roundSetWords(round))];
}

function renderRoundDrillButtons(round) {
  const buttons = buildRoundDrillButtons(round.words);
  for (const button of buttons) {
    const element = $(ROUND_DRILL_BUTTON_IDS[button.kind]);
    element.textContent = button.label;
    element.hidden = button.hidden;
    element.disabled = roundDrillBusy;
  }
  // A set finished offline knows only its hard words: the second button would repeat the first.
  if (round.isLocal) $(ROUND_DRILL_BUTTON_IDS['hard-medium']).hidden = true;
  $('practice-round-drills').hidden = buttons.every(button => button.hidden || (round.isLocal && button.kind !== 'hard'));
  // «Повторити ці слова» belongs to the Нові слова summary: the whole set again, nothing graded.
  const repeat = buildRoundRepeatButton(roundSetWords(round));
  const repeatButton = $(ROUND_DRILL_BUTTON_IDS.all);
  repeatButton.textContent = repeat.label;
  repeatButton.hidden = repeat.hidden || ui.fsrs.kind !== 'new';
  repeatButton.disabled = roundDrillBusy;
}

// True while a round-summary drill's words are being fetched: both buttons wait (a second tap does nothing).
let roundDrillBusy = false;

function setRoundDrillsBusy(isBusy) {
  roundDrillBusy = isBusy;
  for (const id of Object.values(ROUND_DRILL_BUTTON_IDS)) $(id).disabled = isBusy;
}

async function handleRoundDrillClick(kind) {
  const round = ui.fsrs.round;
  const button = round && buildRoundButtons(round).find(candidate => candidate.kind === kind);
  if (!button || !button.count || roundDrillBusy) return;
  const startTab = ui.tab;
  let words;
  setRoundDrillsBusy(true);
  try {
    words = round.isLocal
      ? roundSetWords(round).filter(word => button.wordIds.includes(word.id))
      : (await api.getDrillWords(button.wordIds)).words;
  } catch (error) {
    notice(error.message || 'Помилка');
    return;
  } finally {
    setRoundDrillsBusy(false);
  }
  // The round may have moved on, or the learner may be on another tab: then nothing starts.
  if (ui.fsrs.round !== round || ui.fsrs.status !== 'round-done' || ui.tab !== startTab) return;
  startCustomDrill({ title: button.title, words, returnTo: 'round-summary' });
}

// ---------- 4 · Правила ----------

const patternText = p => [p.title, ...(p.cases || []).flatMap(c => [c.wrong_text, c.right_text])].join(' ');

function sortedPatterns(list) {
  return [...list].sort((a, b) =>
    (b.count - a.count) || String(b.last_on || '').localeCompare(String(a.last_on || '')));
}

function renderPattern(p) {
  const cases = (p.cases || []).slice(0, 3);
  return `<div class="pat">
    <div class="pat-head"><span class="pat-title">${esc(p.title)}</span><span class="pat-count">×${esc(p.count)}</span></div>
    ${p.fix ? `<div class="pat-fix">${esc(p.fix)}</div>` : ''}
    ${cases.length ? `<ul class="cases">${cases.map(c => `<li><s>${esc(c.wrong_text)}</s> → ${esc(c.right_text)}</li>`).join('')}</ul>` : ''}
  </div>`;
}

function ruleGroups() {
  const groups = state.rules.map(r => {
    const patterns = state.patterns.filter(p => p.rule_id === r.id);
    return {
      key: String(r.id),
      title: r.title,
      tag: [r.code, r.category].filter(Boolean).join(' · '),
      errors: errs(r),
      body: r.body || '',
      patterns,
      search: [r.title, r.code, r.body || '', ...patterns.map(patternText)].join(' '),
    };
  });
  const others = state.patterns.filter(p => p.rule_id == null);
  if (others.length) {
    groups.push({
      key: 'other',
      title: 'Інші помилки',
      tag: 'поза правилами',
      errors: others.reduce((n, p) => n + (p.count || 0), 0),
      body: '',
      patterns: others,
      search: others.map(patternText).join(' '),
    });
  }
  return groups;
}

function renderRules() {
  const q = normalise(ui.rules.q);
  const searching = q !== '';
  const groups = ruleGroups();
  const list = $('rules-list');
  if (!groups.length) {
    list.innerHTML = `<p class="empty">Тут з'являться граматичні правила: артиклі, дієслова, порядок слів.</p>`;
    return;
  }
  const visible = searching ? groups.filter(g => normalise(g.search).includes(q)) : groups;
  if (!visible.length) {
    list.innerHTML = '<p class="empty">Нічого не знайдено.</p>';
    return;
  }
  list.innerHTML = visible.map(g => {
    const open = searching || ui.rules.open.has(g.key);
    const pats = sortedPatterns(g.patterns);
    return `<details class="rule" data-key="${esc(g.key)}"${open ? ' open' : ''}>
      <summary><span class="rule-title">${esc(g.title)}</span>${g.errors ? `<span class="badge">${esc(g.errors)}</span>` : ''}<span class="tag">${esc(g.tag)}</span></summary>
      <div class="rule-body">${renderRuleBody(g.body)}${pats.length ? `<h3 class="mh">Мої помилки</h3>${pats.map(renderPattern).join('')}` : ''}</div>
    </details>`;
  }).join('');
}

// ---------- 5 · Фрази ----------

function renderPhrases() {
  const list = $('phrases-list');
  if (!state.phrases.length) {
    list.innerHTML = '<li class="empty">Фраз поки немає.</li>';
    return;
  }
  const items = [...state.phrases].sort((a, b) => b.added_at - a.added_at);
  list.innerHTML = items.map(phrase => {
    const armed = isArmed('phrase', phrase.id);
    const status = phrase.status || 'new';
    return `<li class="item">
      <div class="item-main">
        <div><b>${esc(phrase.nl)}</b> <span class="status st-${esc(status)}">${esc(STATUS_LABEL[status] ?? status)}</span></div>
        <div>${esc(phrase.uk)}</div>
        ${phrase.context ? `<div class="muted">${esc(phrase.context)}</div>` : ''}
      </div>
      <button class="del${armed ? ' armed' : ''}" type="button" data-act="pdel" data-id="${phrase.id}" aria-label="${armed ? 'Підтвердити видалення' : 'Видалити фразу'}">${armed ? 'видалити?' : CLOSE_ICON}</button>
    </li>`;
  }).join('');
}

// ---------- 6 · Тексти ----------

function renderTexts() {
  const box = $('texts-list');
  if (!state.texts.length) {
    box.innerHTML = '<p class="empty">Текстів поки немає.</p>';
    return;
  }
  box.innerHTML = state.texts.map(t => `<article class="text-card">
    <h2 class="text-title">${esc(t.title)}</h2>
    ${t.section ? `<div class="muted">Глава ${esc(t.section)}</div>` : ''}
    <div class="pre-wrap">${esc(t.body)}</div>
  </article>`).join('');
}

// ---------- 5b · Порядок слів ----------

// The set on screen is not replaced by a refetch while the learner is in the middle of it (ready or done); only the
// counts and the list follow. A new set starts when there is none yet, or on «Ще 10» / a rule change (a replace).
// Every fetch takes a number; shouldApplyFetch (logic.js) decides which results are applied: a replace unless a newer
// replace is applied, a live refresh only when it is newer than all applied ones and than the latest replace requested.
let wordOrderFetchCount = 0;
let wordOrderAppliedFetch = 0;
let wordOrderAppliedReplace = 0;
let wordOrderPendingReplace = 0;

function isWordOrderInProgress() {
  return wordOrder.status === 'ready' || wordOrder.status === 'done';
}

function currentWordOrderSentence() {
  return wordOrder.sentences[wordOrder.index] ?? null;
}

// Puts the fetched set on screen, unless a set is in progress and replace is off. Reads the state itself, so it is
// called after the awaits. Returns true when the exercise was replaced.
// showSet is false when no rule is chosen: the set is then fetched for its rule_counts only, and is not shown.
function applyWordOrderSet(set, { replace, showSet }) {
  if (set) {
    wordOrder.canGenerate = !!set.can_generate;
    if (set.rule_counts) wordOrder.ruleCounts = set.rule_counts;
  }
  if (!replace && isWordOrderInProgress()) return false;
  const sentences = showSet && set && Array.isArray(set.sentences) ? set.sentences : [];
  Object.assign(wordOrder, {
    sentences,
    index: 0,
    exercise: sentences.length ? createWordOrderState(sentences[0].tiles) : null,
    checked: null,
    isRetry: false,
    results: [],
    status: !showSet ? 'norules' : sentences.length ? 'ready' : 'empty',
  });
  return true;
}

// Fetches the set (for the chosen rules; all rules when none is chosen, for the counts) and the list, then shows them.
// Errors go to the notice line; the next visit tries again. A result that shouldApplyFetch rejects is ignored.
async function refreshWordOrder({ replace = false } = {}) {
  const fetchNo = ++wordOrderFetchCount;
  if (replace) wordOrderPendingReplace = fetchNo;
  const hasRules = wordOrder.rules.length > 0;
  const rulesQuery = buildRulesQuery(wordOrder.rules, WORD_ORDER_RULES);
  try {
    const [set, rows] = await Promise.all([
      api.getWordOrderSet(rulesQuery),
      api.listOrderSentences(),
    ]);
    if (!shouldApplyFetch({
      fetchNo,
      replace,
      appliedFetch: wordOrderAppliedFetch,
      appliedReplace: wordOrderAppliedReplace,
      pendingReplace: wordOrderPendingReplace,
    })) return;
    wordOrderAppliedFetch = Math.max(wordOrderAppliedFetch, fetchNo);
    if (replace) wordOrderAppliedReplace = fetchNo;
    wordOrder.list = Array.isArray(rows) ? rows : [];
    wordOrder.loaded = true;
    const isReplaced = applyWordOrderSet(set, { replace, showSet: hasRules });
    renderWordOrderRules();
    if (isReplaced) {
      renderWordOrder();
      return;
    }
  } catch (error) {
    notice(error.message || 'Не вдалося завантажити речення');
  }
  renderWordOrderSentences();
}

// Used on the first visit, and on live changes once the set has been loaded (or while the tab is open).
function refreshWordOrderIfNeeded() {
  if (wordOrder.loaded || ui.tab === 'word-order') return refreshWordOrder();
  return undefined;
}

// Runs a list write (generate, import or delete), one at a time. The sentences block shows it; the exercise is not locked.
// Errors go to the notice line.
async function changeSentences(busyKind, write) {
  if (wordOrder.busy) {
    notice('Зачекайте, поки завершиться попередня дія');
    return null;
  }
  wordOrder.busy = busyKind;
  renderWordOrderSentences();
  let result = null;
  try {
    result = await write();
  } catch (error) {
    notice(error.message || 'Помилка');
  }
  wordOrder.busy = '';
  await refreshWordOrder();
  return result;
}

function makeWordTile(text, className) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = `word-tile ${className}`;
  tile.textContent = text;
  return tile;
}

function renderWordOrderExercise() {
  const sentence = currentWordOrderSentence();
  const { exercise, checked, checking } = wordOrder;
  const isLocked = !!checked || checking;
  const answerTiles = readAnswerTiles(exercise);

  $('word-order-uk').textContent = sentence.uk;

  const answerBox = $('word-order-answer');
  answerBox.replaceChildren();
  answerBox.dataset.result = checked ? (checked.is_correct ? 'ok' : 'bad') : '';
  if (!answerTiles.length) {
    const hint = document.createElement('p');
    hint.className = 'word-order__hint';
    hint.textContent = 'Натискай слова знизу';
    answerBox.append(hint);
  }
  exercise.answer.forEach((pileIndex, position) => {
    const tile = makeWordTile(exercise.pile[pileIndex].text, 'word-tile--answer');
    tile.dataset.position = String(position);
    tile.dataset.pileIndex = String(pileIndex);
    tile.disabled = isLocked;
    answerBox.append(tile);
  });

  // A used tile stays in the pile as an invisible copy of the same size, so the pile does not move.
  const pileBox = $('word-order-pile');
  pileBox.replaceChildren();
  for (const tile of exercise.pile) {
    if (tile.used) {
      const gap = makeWordTile(tile.text, 'word-tile--gap');
      gap.setAttribute('aria-hidden', 'true');
      gap.tabIndex = -1;
      gap.disabled = true;
      pileBox.append(gap);
    } else {
      const button = makeWordTile(tile.text, 'word-tile--pile');
      button.dataset.index = String(tile.index);
      button.dataset.pileIndex = String(tile.index);
      button.disabled = isLocked;
      pileBox.append(button);
    }
  }

  const formLabel = $('word-order-order-count');
  formLabel.textContent = formatExpectedFormLabel(sentence.rule);
  formLabel.hidden = !formLabel.textContent;

  const msg = $('word-order-msg');
  const mainLine = $('word-order-main');
  const others = $('word-order-others');
  const othersList = $('word-order-others-list');
  const view = checked ? buildWordOrderCheckView(checked) : null;
  msg.textContent = view ? view.message : '';
  msg.className = view ? `msg ${view.tone}` : 'msg';
  mainLine.textContent = view?.mainOrderLine ?? '';
  mainLine.hidden = !view?.mainOrderLine;
  $('word-order-others-title').textContent = view?.otherOrdersTitle ?? '';
  othersList.replaceChildren(...(view?.otherOrders ?? []).map(order => {
    const item = document.createElement('li');
    item.textContent = order;
    return item;
  }));
  others.hidden = !view?.otherOrders.length;

  $('word-order-check').disabled = !answerTiles.length || isLocked;
  $('word-order-check').hidden = !!checked;
  $('word-order-skip').disabled = isLocked;
  $('word-order-skip').hidden = !!checked;
  $('word-order-next').hidden = !checked;
  $('word-order-retry').hidden = !checked;
  renderWordOrderSchema(checked);
}

// The rule and the schema under the answer message: a row of boxes (Dutch above, role below) with « › » between, and
// the text line. Only after «Перевірити», and only when the sentence has a schema; the next sentence hides it.
function renderWordOrderSchema(checked) {
  const structure = checked?.structure;
  const hasSchema = Array.isArray(structure) && structure.length > 0;
  const row = $('word-order-schema-row');
  row.replaceChildren();
  $('word-order-schema').hidden = !hasSchema;
  if (!hasSchema) return;
  $('word-order-rule').textContent = `Правило: ${ruleLabel(checked.rule)}`;
  structure.forEach((segment, position) => {
    if (position) {
      const separator = document.createElement('span');
      separator.className = 'word-order__sep';
      separator.setAttribute('aria-hidden', 'true');
      separator.textContent = '›';
      row.append(separator);
    }
    const box = document.createElement('div');
    box.className = `word-order__segment ${roleColourClass(segment.role)}`;
    const text = document.createElement('span');
    text.className = 'word-order__segment-text';
    text.textContent = segment.text;
    const role = document.createElement('span');
    role.className = 'word-order__segment-role';
    role.textContent = segment.role;
    box.append(text, role);
    row.append(box);
  });
  $('word-order-schema-text').textContent = formatStructureLine(structure);
}

// The dropdown: its summary, and each checkbox with its count (rules with no sentence are disabled).
function renderWordOrderRules() {
  const { rules, ruleCounts } = wordOrder;
  $('word-order-rules-summary').textContent = formatRuleFilterSummary(rules, WORD_ORDER_RULES);
  for (const rule of WORD_ORDER_RULES) {
    const item = wordOrderRuleItems.get(rule);
    if (!item) continue;
    const count = ruleCounts ? (ruleCounts[rule] ?? 0) : null;
    const checked = rules.includes(rule);
    item.input.checked = checked;
    // A rule with no sentence is disabled, unless it is chosen: the learner can always untick a chosen rule.
    item.input.disabled = count === 0 && !checked;
    item.count.textContent = count === null ? '' : `(${count})`;
  }
}

// The whole tab: the exercise, the summary and the sentences block.
function renderWordOrder() {
  const { status, sentences, index, results, ruleCounts } = wordOrder;
  const isReady = status === 'ready' && !!currentWordOrderSentence();
  const isDone = status === 'done';
  const isEmpty = status === 'empty';
  // Empty under the chosen rules while other sentences exist: say so, instead of the hint about adding sentences.
  const isFilteredOut = isEmpty && !!ruleCounts && Object.values(ruleCounts).some(count => count > 0);

  $('word-order-exercise').hidden = !isReady;
  $('word-order-summary').hidden = !isDone;
  $('word-order-empty').hidden = !isEmpty;
  $('word-order-empty-all').hidden = isFilteredOut;
  $('word-order-empty-filter').hidden = !isFilteredOut;
  $('word-order-norules').hidden = status !== 'norules';
  $('word-order-progress').textContent = isReady ? formatWordOrderProgress(index + 1, sentences.length) : '';
  if (isReady) renderWordOrderExercise();
  if (isDone) {
    // Skipped sentences are not in results, so the total is the number answered.
    $('word-order-result').textContent = formatWordOrderSummary(results.filter(Boolean).length, results.length);
  }
  $('word-order-more').disabled = wordOrder.loadingMore;
  $('word-order-more').classList.toggle('is-busy', wordOrder.loadingMore);
  celebrateWhenShown($('word-order-summary'), {
    petalCount: choosePetalCount(results.filter(Boolean).length, results.length),
    numbers: [$('word-order-result')],
  });

  renderWordOrderSentences();
}

// Live refreshes (SSE, poll, visibilitychange) during a set update only the sentences block: the tiles and the focus stay.
function renderWordOrderLive() {
  if (isWordOrderInProgress()) renderWordOrderSentences();
  else renderWordOrder();
}

function renderWordOrderSentences() {
  const { list, canGenerate, busy } = wordOrder;
  $('word-order-sentences-title').textContent = `Речення (${list.length})`;

  const generate = $('word-order-generate');
  generate.hidden = !canGenerate;
  generate.disabled = !!busy;
  generate.textContent = busy === 'generate' ? 'Генерую' : 'Згенерувати ще 20';   // the dots are .is-busy's
  generate.classList.toggle('is-busy', busy === 'generate');
  $('word-order-import-button').disabled = !!busy;

  const box = $('word-order-list');
  if (!list.length) {
    box.innerHTML = '<li class="empty">Речень поки немає.</li>';
    return;
  }
  box.replaceChildren(...list.map(sentence => {
    const row = document.createElement('li');
    row.className = 'item';
    const main = document.createElement('div');
    main.className = 'item-main';
    const nl = document.createElement('div');
    const bold = document.createElement('b');
    bold.textContent = sentence.nl;
    nl.append(bold);
    const uk = document.createElement('div');
    uk.textContent = sentence.uk;
    main.append(nl, uk);
    for (const line of buildAlsoOrderLines(sentence.alt_orders)) {
      const also = document.createElement('div');
      also.className = 'muted word-order__also';
      also.textContent = line;
      main.append(also);
    }
    const wrongFormsLine = formatWrongFormsLine(sentence.wrong_forms);
    if (wrongFormsLine) {
      const forms = document.createElement('div');
      forms.className = 'muted word-order__also';
      forms.textContent = wrongFormsLine;
      main.append(forms);
    }
    const stats = document.createElement('span');
    stats.className = 'muted';
    stats.textContent = formatSentenceStats(sentence);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.dataset.id = String(sentence.id);
    del.setAttribute('aria-label', 'Видалити речення');
    del.append(createCloseIcon());
    row.append(main, stats, del);
    return row;
  }));
}

// Moves the keyboard focus to the target the logic.js focus helpers chose; null leaves it where it is.
function focusWordOrderTarget(target) {
  if (!target) return;
  if (target.kind === 'check') {
    $('word-order-check').focus();
  } else if (target.kind === 'pile') {
    $('word-order-pile').querySelector(`button[data-index="${target.index}"]`)?.focus();
  } else {
    $('word-order-answer').querySelector(`button[data-position="${target.position}"]`)?.focus();
  }
}

// After the sentence changes (next, skip, a replaced set): the first free pile tile, or «Ще 10» when the set is done.
function focusAfterSentenceChange() {
  if (wordOrder.status === 'done') {
    $('word-order-more').focus();
  } else if (wordOrder.exercise) {
    focusWordOrderTarget(chooseFirstPileFocus(wordOrder.exercise));
  }
}

// Puts the sentence at index on screen; past the last one the set is done.
function showSentenceAt(index) {
  wordOrder.index = index;
  wordOrder.checked = null;
  wordOrder.isRetry = false;
  if (index >= wordOrder.sentences.length) {
    wordOrder.status = 'done';
    wordOrder.exercise = null;
  } else {
    wordOrder.exercise = createWordOrderState(wordOrder.sentences[index].tiles);
  }
}

// Drops the sentence on screen from the set (skipped, or deleted meanwhile) and shows the next one. Not counted.
function skipCurrentSentence() {
  Object.assign(wordOrder, skipSentenceInSet(wordOrder));
  showSentenceAt(wordOrder.index);
}

// The tiles that moved glide from their old place to the new one.
function renderWordOrderExerciseWithMoves() {
  const boxes = [$('word-order-answer'), $('word-order-pile')];
  const rects = snapshotTiles(boxes);
  renderWordOrderExercise();
  playTileMoves(rects, boxes);
}

function handleWordOrderPileClick(event) {
  const button = event.target.closest('button[data-index]');
  if (!button || wordOrder.checked || wordOrder.checking) return;
  const pileIndex = Number(button.dataset.index);
  wordOrder.exercise = placeTile(wordOrder.exercise, pileIndex);
  renderWordOrderExerciseWithMoves();
  focusWordOrderTarget(chooseFocusAfterPlace(wordOrder.exercise, pileIndex));
}

function handleWordOrderAnswerClick(event) {
  const button = event.target.closest('button[data-position]');
  if (!button || wordOrder.checked || wordOrder.checking) return;
  const position = Number(button.dataset.position);
  wordOrder.exercise = returnTile(wordOrder.exercise, position);
  renderWordOrderExerciseWithMoves();
  focusWordOrderTarget(chooseFocusAfterReturn(wordOrder.exercise, position));
}

// Only this request locks the exercise. A sentence deleted meanwhile (404) is skipped with a notice.
async function handleWordOrderCheck() {
  const sentence = currentWordOrderSentence();
  const tiles = readAnswerTiles(wordOrder.exercise);
  if (!sentence || !tiles.length || wordOrder.checked || wordOrder.checking) return;
  wordOrder.checking = true;
  renderWordOrderExercise();
  let result = null;
  let isMissing = false;
  try {
    result = await api.answerWordOrder(sentence.id, tiles);
  } catch (error) {
    if (error.status === 404) isMissing = true;
    else notice(error.message || 'Помилка');
  }
  wordOrder.checking = false;
  // The set may have been replaced while the check was in flight: only the sentence still on screen takes the answer.
  const isStillOnScreen = currentWordOrderSentence() === sentence;
  if (isMissing && isStillOnScreen) {
    skipCurrentSentence();
    notice('Це речення вже видалено. Пропускаємо.');
    renderWordOrder();
    focusAfterSentenceChange();
  } else if (result && isStillOnScreen) {
    wordOrder.checked = result;
    // Only the first try of a sentence counts in the set's summary; «Ще раз» tries are recorded but not counted again.
    if (!wordOrder.isRetry) wordOrder.results.push(!!result.is_correct);
    renderWordOrderExercise();
    if (result.is_correct) waveTiles($('word-order-answer'));
    else replayClass($('word-order-answer'), 'shake');
    $('word-order-next').focus();
  } else {
    renderWordOrder();
  }
}

// «Пропустити»: the sentence leaves the set without a result.
function handleWordOrderSkip() {
  if (!currentWordOrderSentence() || wordOrder.checked || wordOrder.checking) return;
  skipCurrentSentence();
  renderWordOrder();
  focusAfterSentenceChange();
}

function handleWordOrderNext() {
  if (!wordOrder.checked) return;
  showSentenceAt(wordOrder.index + 1);
  renderWordOrder();
  focusAfterSentenceChange();
}

// «Ще раз»: the same sentence again, with the tiles back in the pile.
function handleWordOrderRetry() {
  const sentence = currentWordOrderSentence();
  if (!sentence || !wordOrder.checked) return;
  Object.assign(wordOrder, { checked: null, isRetry: true, exercise: createWordOrderState(sentence.tiles) });
  renderWordOrder();
  focusAfterSentenceChange();
}

// «Повторити ці речення»: the finished set again from its first sentence, with a new summary.
function handleWordOrderRepeat() {
  if (wordOrder.status !== 'done' || !wordOrder.sentences.length) return;
  Object.assign(wordOrder, { status: 'ready', results: [] });
  showSentenceAt(0);
  renderWordOrder();
  focusAfterSentenceChange();
}

async function handleWordOrderMore() {
  if (wordOrder.loadingMore) return;
  wordOrder.loadingMore = true;
  renderWordOrder();
  await refreshWordOrder({ replace: true });
  wordOrder.loadingMore = false;
  renderWordOrder();
  focusAfterSentenceChange();
}

async function handleWordOrderGenerate() {
  const result = await changeSentences('generate', () => api.generateOrderSentences(20));
  if (result) $('word-order-import-msg').textContent = formatImportResult(result);
}

async function handleWordOrderImport(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  $('word-order-import-msg').textContent = '';
  const result = await changeSentences('import', async () => api.importOrderSentences(await file.text()));
  if (result) $('word-order-import-msg').textContent = formatImportResult(result);
}

function handleWordOrderListClick(event) {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const sentence = wordOrder.list.find(item => item.id === id);
  if (!sentence) return;
  askConfirm({
    title: 'Видалити речення?',
    text: `Видалити речення "${sentence.nl}"? Його відповіді теж буде видалено.`,
    onConfirm: () => changeSentences('delete', () => api.deleteOrderSentence(id)),
  });
}

// The dropdown's choice: saved, shown, and a new set loaded after a short pause, so a run of taps loads it once.
function setWordOrderRules(rules) {
  wordOrder.rules = WORD_ORDER_RULES.filter(rule => rules.includes(rule));
  try { localStorage.setItem(WORD_ORDER_RULES_KEY, JSON.stringify(wordOrder.rules)); } catch { /* storage unavailable */ }
  renderWordOrderRules();
  clearTimeout(wordOrderRulesTimer);
  wordOrderRulesTimer = setTimeout(() => {
    wordOrderRulesTimer = 0;
    refreshWordOrder({ replace: true });
  }, 300);
}

function handleWordOrderRulesChange(event) {
  if (event.target.type !== 'checkbox') return;
  setWordOrderRules(WORD_ORDER_RULES.filter(rule => wordOrderRuleItems.get(rule)?.input.checked));
}

// Reads the saved choice; a missing or broken value means all rules.
function loadWordOrderRules() {
  let text = null;
  try { text = localStorage.getItem(WORD_ORDER_RULES_KEY); } catch { /* storage unavailable */ }
  return parseStoredRules(text, WORD_ORDER_RULES);
}

// One checkbox per rule, built once; renderWordOrderRules keeps their state and counts up to date.
function buildWordOrderRuleList() {
  const list = $('word-order-rules-list');
  list.replaceChildren(...WORD_ORDER_RULES.map(rule => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    label.className = 'word-order__rule-option';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = rule;
    const name = document.createElement('span');
    name.textContent = ruleLabel(rule);
    const count = document.createElement('span');
    count.className = 'muted';
    label.append(input, name, count);
    item.append(label);
    wordOrderRuleItems.set(rule, { input, count });
    return item;
  }));
}

// ---------- Вправи з правил ----------

const RULE_QUIZ_SET_SIZE = 10;
const RULE_QUIZ_STORAGE_KEY = 'ruleQuizRuleIds';

// The rules with their numbers, read each time the setup shows. The choice of rules is kept on this phone.
async function loadRuleQuizOverview() {
  const quiz = ui.ruleQuiz;
  if (quiz.selectedRuleIds === null) {
    try {
      const saved = JSON.parse(localStorage.getItem(RULE_QUIZ_STORAGE_KEY) ?? 'null');
      if (Array.isArray(saved)) quiz.selectedRuleIds = saved;
    } catch { /* storage unavailable */ }
  }
  try {
    quiz.overview = await api.getRuleQuizRules();
    quiz.error = '';
  } catch (error) {
    quiz.error = error.message || 'Помилка';
  }
  if (ui.tab === 'rule-quiz') renderRuleQuiz();
}

function findSelectedRuleQuizIds() {
  const allIds = (ui.ruleQuiz.overview?.rules ?? []).map(rule => rule.id);
  const selected = ui.ruleQuiz.selectedRuleIds;
  return selected === null ? allIds : allIds.filter(id => selected.includes(id));
}

function setRuleQuizRules(ruleIds) {
  ui.ruleQuiz.selectedRuleIds = ruleIds;
  try {
    if (ruleIds === null) localStorage.removeItem(RULE_QUIZ_STORAGE_KEY);
    else localStorage.setItem(RULE_QUIZ_STORAGE_KEY, JSON.stringify(ruleIds));
  } catch { /* storage unavailable */ }
  renderRuleQuiz();
}

function handleRuleQuizRulesChange() {
  const checkedIds = [...$('rule-quiz-rules-list').querySelectorAll('input:checked')].map(input => Number(input.value));
  const allCount = ui.ruleQuiz.overview?.rules.length ?? 0;
  setRuleQuizRules(checkedIds.length === allCount ? null : checkedIds);
}

async function startRuleQuizSet() {
  const quiz = ui.ruleQuiz;
  const ruleIds = findSelectedRuleQuizIds();
  if (!ruleIds.length) return;
  quiz.status = 'loading';
  quiz.error = '';
  renderRuleQuiz();
  try {
    const allCount = quiz.overview?.rules.length ?? 0;
    const set = await api.startRuleQuizSet(ruleIds.length === allCount ? undefined : ruleIds, RULE_QUIZ_SET_SIZE);
    Object.assign(quiz, { exercises: set.exercises, index: 0, results: [], status: 'question' });
    showRuleQuizExercise();
  } catch (error) {
    quiz.status = 'setup';
    quiz.error = error.message || 'Помилка';
    renderRuleQuiz();
  }
}

function showRuleQuizExercise() {
  const quiz = ui.ruleQuiz;
  quiz.current = { exercise: quiz.exercises[quiz.index], result: null, chosen: null };
  $('rule-quiz-input').value = '';
  renderRuleQuiz();
  replayClass($('rule-quiz-exercise'), 'rise-in');
  if (quiz.current.exercise.kind === 'gap') $('rule-quiz-input').focus();
}

async function submitRuleQuizAnswer(answer, skipped) {
  const quiz = ui.ruleQuiz;
  const current = quiz.current;
  if (!current || current.result || quiz.isAnswering) return;
  if (!skipped && !answer.trim()) {
    $('rule-quiz-input').focus();
    return;
  }
  quiz.isAnswering = true;
  try {
    current.result = await api.answerRuleQuiz(current.exercise.id, answer, skipped);
    current.chosen = skipped ? null : answer;
    quiz.results.push({ exercise: current.exercise, given: current.chosen, ...current.result });
  } catch (error) {
    $('rule-quiz-msg').textContent = error.message || 'Помилка';
    $('rule-quiz-msg').className = 'msg bad';
    return;
  } finally {
    quiz.isAnswering = false;
  }
  renderRuleQuiz();
  $('rule-quiz-next').focus();
}

function showNextRuleQuizExercise() {
  const quiz = ui.ruleQuiz;
  quiz.index += 1;
  if (quiz.index < quiz.exercises.length) {
    showRuleQuizExercise();
    return;
  }
  quiz.status = 'summary';
  quiz.current = null;
  renderRuleQuiz();
  $('rule-quiz-more').focus();
}

function renderRuleQuiz() {
  const quiz = ui.ruleQuiz;
  $('rule-quiz-setup').hidden = quiz.status !== 'setup';
  $('rule-quiz-loading').hidden = quiz.status !== 'loading';
  $('rule-quiz-exercise').hidden = quiz.status !== 'question';
  $('rule-quiz-summary').hidden = quiz.status !== 'summary';
  $('rule-quiz-error').hidden = !quiz.error;
  $('rule-quiz-error').textContent = quiz.error;
  if (quiz.status === 'setup') renderRuleQuizSetup();
  if (quiz.status === 'question') renderRuleQuizExercise();
  if (quiz.status === 'summary') renderRuleQuizSummary();
  renderRuleQuizLoader(quiz.status === 'loading');
  const correctCount = quiz.results.filter(result => result.is_correct).length;
  celebrateWhenShown($('rule-quiz-summary'), {
    petalCount: choosePetalCount(correctCount, quiz.results.length),
    numbers: [$('rule-quiz-result')],
  });
}

// While the model writes the set: the sprout grows in its pot and the caption changes every 2 seconds.
let ruleQuizLoaderTimer = 0;
function renderRuleQuizLoader(isLoading) {
  if (!isLoading) {
    clearInterval(ruleQuizLoaderTimer);
    ruleQuizLoaderTimer = 0;
    return;
  }
  if (ruleQuizLoaderTimer) return;
  const pot = $('rule-quiz-loading-pot');
  if (!pot.firstChild) pot.append(makeGrowingPot());
  let turn = 0;
  const caption = $('rule-quiz-loading-text');
  const showCaption = () => {
    caption.textContent = pickLoadingPhrase(turn);
    replayClass(caption, 'msg-enter');
  };
  showCaption();
  ruleQuizLoaderTimer = setInterval(() => { turn += 1; showCaption(); }, 2000);
}

function renderRuleQuizSetup() {
  const rules = ui.ruleQuiz.overview?.rules ?? [];
  const selectedIds = findSelectedRuleQuizIds();
  $('rule-quiz-rules-summary').textContent = formatRuleQuizSelection(selectedIds.length, rules.length);
  $('rule-quiz-rules-list').replaceChildren(...rules.map(rule => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    label.className = 'word-order__rule-option';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = String(rule.id);
    input.checked = selectedIds.includes(rule.id);
    const text = document.createElement('span');
    const title = document.createElement('span');
    title.className = 'rule-quiz__rule-title';
    title.textContent = `${rule.code} · ${rule.title}`;
    const stats = document.createElement('span');
    stats.className = 'muted rule-quiz__rule-stats';
    stats.textContent = formatRuleQuizRuleStats(rule);
    text.append(title, stats);
    label.append(input, text);
    item.append(label);
    return item;
  }));
  $('rule-quiz-start').disabled = !selectedIds.length || !ui.ruleQuiz.overview;
}

function renderRuleQuizExercise() {
  const quiz = ui.ruleQuiz;
  const { exercise, result, chosen } = quiz.current;
  // The pulse, the shake, the sprout and the rise play once, when the result arrives; live re-renders keep still.
  const resultKey = result ? `${quiz.index}:${result.is_correct}:${result.answer}` : '';
  const isFreshResult = !!result && $('rule-quiz-exercise').dataset.result !== resultKey;
  $('rule-quiz-exercise').dataset.result = resultKey;
  $('rule-quiz-progress').textContent = formatRuleQuizProgress(quiz.index, quiz.exercises.length);
  $('rule-quiz-rule').textContent = `${exercise.rule_code} · ${exercise.rule_title}`;
  $('rule-quiz-question').textContent = exercise.question;
  renderRuleQuizSentence(exercise, result, isFreshResult);
  const isGap = exercise.kind === 'gap';
  $('rule-quiz-form').hidden = !isGap || !!result;
  $('rule-quiz-options').hidden = isGap;
  if (!isGap) {
    $('rule-quiz-options').classList.toggle('rule-quiz__options--sentences', !exercise.sentence);
    $('rule-quiz-options').replaceChildren(...exercise.options.map(option => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rule-quiz__option';
      button.dataset.option = option;
      button.textContent = option;
      button.lang = 'nl';
      button.disabled = !!result;
      if (result && option === result.answer) {
        button.classList.add('rule-quiz__option--right');
        if (isFreshResult) button.classList.add('pulse-once');
      }
      if (result && option === chosen && !result.is_correct) button.classList.add('rule-quiz__option--wrong');
      return button;
    }));
  }
  const message = $('rule-quiz-msg');
  if (result) {
    const others = result.accepted_answers.length ? ` (або: ${result.accepted_answers.join(', ')})` : '';
    const text = result.is_correct ? `✓ Правильно${others}` : `✗ Правильно: ${result.answer}${others}`;
    if (isFreshResult) {
      message.textContent = text;
      message.className = `msg ${result.is_correct ? 'ok' : 'bad'}`;
      if (result.is_correct) message.prepend(makeSprout());
      replayClass(message, 'msg-enter');
    }
  } else {
    message.textContent = '';
    message.className = 'msg';
  }
  $('rule-quiz-translation').hidden = !result?.translation;
  $('rule-quiz-translation').textContent = result?.translation ?? '';
  $('rule-quiz-explanation').hidden = !result;
  $('rule-quiz-explanation').textContent = result?.explanation ?? '';
  $('rule-quiz-skip').hidden = !!result;
  $('rule-quiz-next').hidden = !result;
  $('rule-quiz-next').textContent = quiz.index + 1 < quiz.exercises.length ? 'Далі' : 'Підсумок';
}

// The Dutch sentence with its gap: empty before the answer, the right answer after it.
function renderRuleQuizSentence(exercise, result, isFreshResult) {
  const sentenceElement = $('rule-quiz-sentence');
  const parts = splitRuleQuizSentence(exercise.sentence);
  sentenceElement.hidden = !parts;
  if (!parts) return;
  const gap = document.createElement('span');
  gap.className = `rule-quiz__gap${result ? (result.is_correct ? ' rule-quiz__gap--right' : ' rule-quiz__gap--wrong') : ''}`;
  gap.textContent = result ? result.answer : '＿＿＿';
  if (isFreshResult) gap.classList.add(result.is_correct ? 'pulse-once' : 'shake');
  const pieces = [parts.before, gap, parts.after];
  if (exercise.hint) {
    const hint = document.createElement('span');
    hint.className = 'muted rule-quiz__hint';
    hint.textContent = ` (${exercise.hint})`;
    pieces.push(hint);
  }
  sentenceElement.replaceChildren(...pieces);
}

function renderRuleQuizSummary() {
  const results = ui.ruleQuiz.results;
  $('rule-quiz-result').textContent = formatRuleQuizResult(results);
  $('rule-quiz-mistakes').replaceChildren(...results.filter(result => !result.is_correct).map(result => {
    const item = document.createElement('li');
    const sentence = document.createElement('p');
    sentence.className = 'rule-quiz__mistake-sentence';
    sentence.lang = 'nl';
    const { exercise } = result;
    sentence.textContent = exercise.sentence ? exercise.sentence.replace('___', result.answer) : result.answer;
    const detail = document.createElement('p');
    detail.className = 'muted rule-quiz__mistake-detail';
    const givenText = result.given === null ? 'не знаю' : `твоя відповідь: ${result.given}`;
    detail.textContent = `${exercise.rule_code} · ${givenText} — ${result.explanation}`;
    item.append(sentence, detail);
    return item;
  }));
}

// ---------- achievements (Профіль card, the Досягнення tab, unlock toasts; docs/WEEK_GOAL_CALENDAR_ACHIEVEMENTS.md §5) ----------

const ACHIEVEMENTS_SEEN_KEY = 'achievementsSeen';
const ACHIEVEMENT_TOAST_MS = 2600;
const ACHIEVEMENT_TOAST_LEAVE_MS = 300;
const achievementToastQueue = [];
let isAchievementToastShowing = false;
let achievementsRequest = 0;

// The medals for Профіль and Досягнення. A request that a newer one overtook is dropped. A failed request keeps the
// medals already shown.
async function loadAchievements() {
  const request = ++achievementsRequest;
  let data = null;
  try {
    data = await api.getAchievements();
  } catch {
    data = null;
  }
  if (request !== achievementsRequest) return;
  if (data) {
    ui.achievements = { status: 'ready', data };
    announceNewAchievements(data.achievements);
  } else {
    ui.achievements = { ...ui.achievements, status: 'failed' };
  }
  renderAchievementsPage();
  if (ui.tab === 'home') renderHome();
}

function readSeenAchievements() {
  try {
    const stored = JSON.parse(localStorage.getItem(ACHIEVEMENTS_SEEN_KEY) ?? 'null');
    return Array.isArray(stored) ? stored : null;
  } catch {
    return null;
  }
}

// Unlocks not seen yet get a toast, one after another; then every unlock counts as seen. The first load (nothing
// saved yet) saves them silently, so the learner is not flooded. Without storage no toast ever shows.
function announceNewAchievements(achievements) {
  const seen = readSeenAchievements();
  const seenIds = seen ?? [];
  const fresh = findNewUnlocks(achievements, seenIds, seen === null);
  try {
    localStorage.setItem(ACHIEVEMENTS_SEEN_KEY, JSON.stringify(markUnlockedSeen(achievements, seenIds)));
  } catch { /* storage unavailable: the toasts may come again */ }
  if (fresh.length) {
    achievementToastQueue.push(...fresh);
    showNextAchievementToast();
  }
}

// One toast at a time at the top: the medal pops and a shine passes over it, then the toast leaves. It never blocks input.
function showNextAchievementToast() {
  if (isAchievementToastShowing || !achievementToastQueue.length) return;
  const achievement = achievementToastQueue.shift();
  isAchievementToastShowing = true;
  const toast = document.createElement('div');
  toast.className = 'achievement-toast';
  const medal = createMedal(achievement, 'medal--small medal--shine');
  const text = document.createElement('span');
  text.className = 'achievement-toast__text';
  text.textContent = formatAchievementToast(achievement);
  toast.append(medal, text);
  $('achievement-toasts').append(toast);
  replayClass(medal, 'medal--pop');
  setTimeout(() => {
    toast.classList.add('achievement-toast--out');
    setTimeout(() => {
      toast.remove();
      isAchievementToastShowing = false;
      showNextAchievementToast();
    }, ACHIEVEMENT_TOAST_LEAVE_MS);
  }, ACHIEVEMENT_TOAST_MS);
}

// A medal: a round badge, gold when unlocked, muted with the icon greyed when not.
function createMedal(achievement, extraClass = '') {
  const medal = document.createElement('span');
  medal.className = ['medal', achievement.unlocked ? 'medal--unlocked' : 'medal--locked', extraClass].filter(Boolean).join(' ');
  medal.append(drawAchievementIcon(achievement.icon));
  return medal;
}

// The Досягнення tab: one section per group, a grid of medals in the server's order.
function renderAchievementsPage() {
  const { status, data } = ui.achievements;
  const messageByStatus = { loading: 'Завантаження…', failed: 'Не вдалося завантажити досягнення' };
  $('achievements-message').textContent = data ? '' : messageByStatus[status] ?? '';
  const groups = data ? groupAchievements(data.groups, data.achievements) : [];
  $('achievements-groups').replaceChildren(...groups.map(createAchievementGroup));
}

function createAchievementGroup(group) {
  const section = document.createElement('section');
  section.className = 'achievement-group';
  const title = document.createElement('h2');
  title.id = `achievement-group-${group.id}`;
  title.className = 'stats-card__title';
  title.textContent = group.title;
  section.setAttribute('aria-labelledby', title.id);
  const grid = document.createElement('div');
  grid.className = 'medal-grid';
  grid.append(...group.items.map(createMedalCell));
  section.append(title, grid);
  return section;
}

// One medal of the grid: the whole cell is the tap target (at least 44px tall); a locked one shows its progress.
function createMedalCell(achievement) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'medal-cell';
  cell.dataset.achievement = achievement.id;
  cell.setAttribute('aria-label', `${achievement.title}. ${formatAchievementLeft(achievement)}`);
  cell.append(createMedal(achievement));
  const title = document.createElement('span');
  title.className = 'medal-cell__title';
  title.textContent = achievement.title;
  cell.append(title);
  if (!achievement.unlocked) {
    const bar = document.createElement('span');
    bar.className = 'medal-bar';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.style.width = `${achievementProgressPercent(achievement)}%`;
    bar.append(fill);
    const count = document.createElement('span');
    count.className = 'medal-cell__count';
    count.textContent = formatAchievementProgress(achievement);
    cell.append(bar, count);
  }
  return cell;
}

// The detail dialog of one medal: its description and «Отримано» or what is left.
function openAchievementDialog(id) {
  const achievement = ui.achievements.data?.achievements.find(item => item.id === id);
  if (!achievement) return;
  const medal = $('achievement-dialog-medal');
  medal.className = `medal medal--large ${achievement.unlocked ? 'medal--unlocked' : 'medal--locked'}`;
  medal.replaceChildren(drawAchievementIcon(achievement.icon));
  $('achievement-dialog-title').textContent = achievement.title;
  $('achievement-dialog-description').textContent = achievement.description;
  $('achievement-dialog-left').textContent = formatAchievementLeft(achievement);
  $('achievement-dialog-bar').style.width = `${achievementProgressPercent(achievement)}%`;
  $('achievement-dialog-count').textContent = formatAchievementProgress(achievement);
  const dialog = $('achievement-dialog');
  if (!dialog.open) dialog.showModal();
}

function handleMedalClick(event) {
  const medal = event.target.closest('[data-achievement]');
  if (medal) openAchievementDialog(medal.dataset.achievement);
}

// ---------- wiring ----------

function bindEvents() {
  // Bottom bar, home tiles and the Профіль links: any button with a data-tab opens that tab.
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-tab]');
    if (!button) return;
    showTab(button.dataset.tab);
    // A home tile or a Профіль link is hidden by the switch: move focus to the new tab's heading.
    if (!button.closest('#bottom-nav')) focusTabHeading();
  });
  $('home-next').addEventListener('click', handleHomeNextClick);
  $('learn-resume').addEventListener('click', resumeLearnPractice);
  $('learn-new').addEventListener('click', () => openFsrsPractice('fsrs'));
  $('learn-review').addEventListener('click', () => openFsrsPractice('review'));
  $('learn-article').addEventListener('click', openArticlePractice);
  $('learn-struggling').addEventListener('click', handleHomeStrugglingTile);
  $('learn-decks').addEventListener('click', handleLearnDecksClick);
  $('exercise-close').addEventListener('click', closeExercise);
  $('known-check-chips').addEventListener('click', handleKnownCheckChipClick);
  $('known-check-all').addEventListener('click', handleKnownCheckAll);
  $('known-check-done').addEventListener('click', handleKnownCheckDone);
  $('known-check-next').addEventListener('click', loadKnownCheck);
  // A tap on the dimmed area around the word sheet closes it.
  $('word-sheet-edit-button').addEventListener('click', startWordEdit);
  $('word-sheet-edit-cancel').addEventListener('click', () => {
    const word = state.words.find(stored => stored.id === ui.table.sheetWordId);
    if (word) openWordSheet(word);
  });
  $('word-sheet-edit').addEventListener('submit', event => {
    event.preventDefault();
    saveWordEdit();
  });
  $('achievements-groups').addEventListener('click', handleMedalClick);
  $('achievement-dialog').addEventListener('click', event => {
    if (event.target === $('achievement-dialog')) $('achievement-dialog').close();
  });
  $('word-sheet').addEventListener('click', event => {
    if (event.target === $('word-sheet')) $('word-sheet').close();
  });
  $('stats-periods').addEventListener('click', handleStatsPeriodClick);
  $('stats-calendar-grid').addEventListener('click', handleCalendarClick);
  $('goal-form').addEventListener('submit', handleGoalSave);
  $('tab-settings').addEventListener('change', handleThemeChange);
  $('chapter-form').addEventListener('submit', handleChapterSave);
  $('week-periods').addEventListener('click', handleWeekPeriodClick);
  $('week-story').addEventListener('click', handleWeekZoneClick);
  // A mouse already selected the bar on hover, so its click keeps it; a tap toggles it.
  $('stats-chart').addEventListener('click', event => {
    handleChartBarSelect(event, { isToggle: event.pointerType !== 'mouse' });
  });
  $('stats-chart').addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse') handleChartBarSelect(event, { isToggle: false });
  });

  // "i" buttons open and close the text block they control.
  document.querySelectorAll('[data-hint-button]').forEach(button => {
    button.addEventListener('click', () => setHintOpen(button, button.getAttribute('aria-expanded') !== 'true'));
  });

  // Delete confirmation: Cancel and Escape close it; only "Видалити" runs the delete.
  const deleteDialog = $('delete-dialog');
  $('delete-dialog-cancel').addEventListener('click', () => deleteDialog.close());
  $('delete-dialog-confirm').addEventListener('click', () => {
    const pending = pendingConfirm;
    pendingConfirm = null;
    deleteDialog.close();
    pending?.onConfirm();
  });
  deleteDialog.addEventListener('close', () => { pendingConfirm = null; });

  // Словник
  fillCategorySelect($('table-category'), 'усі теми');
  fillCategorySelect($('word-form').elements.category, '— визначить автоматично');
  fillCategorySelect($('word-sheet-edit').elements.category, '— визначить автоматично');
  $('table-q').addEventListener('input', event => {
    ui.table.q = event.target.value;
    renderTable();
  });
  $('table-category').addEventListener('change', event => {
    ui.table.category = event.target.value;
    renderTable();
  });
  for (const button of document.querySelectorAll('#tab-table [data-filter]')) {
    button.addEventListener('click', () => {
      ui.table.filter = button.dataset.filter;
      renderTable();
    });
  }
  $('words-list').addEventListener('click', event => {
    const opener = event.target.closest('button[data-act="wopen"]');
    const word = opener && state.words.find(stored => stored.id === Number(opener.dataset.id));
    if (word) openWordSheet(word);
  });
  $('word-add-open').addEventListener('click', openAddSheet);
  $('word-add-cancel').addEventListener('click', () => $('word-add-sheet').close());
  $('word-add-sheet').addEventListener('click', event => {
    if (event.target === $('word-add-sheet')) $('word-add-sheet').close();
  });
  $('word-form').addEventListener('click', event => {
    const button = event.target.closest('button[data-priority]');
    if (!button) return;
    $('word-form').elements.priority.value = button.dataset.priority;
    setPriorityChoice($('word-form'), button.dataset.priority);
  });
  $('word-form').addEventListener('submit', handleWordAdd);
  $('word-sheet-priority').addEventListener('click', handleSheetPriorityClick);
  $('word-sheet-delete-button').addEventListener('click', handleSheetDelete);
  $('suggest-button').addEventListener('click', loadWordSuggestions);
  $('suggest-list').addEventListener('change', updateSuggestCount);
  $('suggest-cancel').addEventListener('click', () => {
    ui.suggest.items = [];
    setSuggestView('idle');
  });
  $('suggest-form').addEventListener('submit', handleSuggestionAdd);

  // Картки
  $('cards-mode').addEventListener('change', event => {
    ui.cards.mode = event.target.value;
    ui.cards.flipped = false;
    ensureCardsBatch();
    renderCards();
  });
  $('cards-direction').addEventListener('change', event => {
    ui.cards.front = event.target.value;
    renderCards();
  });
  $('card').addEventListener('click', handleCardClick);
  $('card-skip-button').addEventListener('click', () => {
    if (ui.cards.mode === 'words') {
      ui.cards.flipped = true;
      renderCards();
      // «Не знаю» is hidden once the card is turned; «Далі» takes the focus.
      $('card-next').focus();
    } else {
      gradeCardPhrase('again', true);
    }
  });
  $('card-next').addEventListener('click', () => {
    if (ui.cards.mode === 'words') showNextWordCard();
    else advanceCardPhrase();
  });
  $('card-grades').addEventListener('click', event => {
    const button = event.target.closest('button[data-card-grade]');
    if (button) gradeCardPhrase(button.dataset.cardGrade, false);
  });

  // Практика
  $('practice-mode').addEventListener('change', event => {
    // 'custom' is not a choice (its option is disabled, iOS can still send it): an idle drill means the daily practice.
    const choice = event.target.value === 'custom' && ui.custom.status === 'idle' ? fsrsModeForKind(ui.fsrs.kind) : event.target.value;
    if (choice === 'custom') {
      renderPractice();
      return;
    }
    choosePracticeMode(choice);
  });
  $('practice-form').addEventListener('submit', event => {
    event.preventDefault();
    submitPractice();
  });
  // A tap on these buttons does not take the focus from the answer field: the keyboard stays open.
  for (const id of ['practice-btn', 'practice-skip-button', 'practice-override-button']) {
    for (const type of ['pointerdown', 'mousedown']) {
      $(id).addEventListener(type, event => {
        if (document.activeElement === $('practice-input')) event.preventDefault();
      });
    }
  }
  $('practice-skip-button').addEventListener('click', handlePracticeSkipClick);
  bindArticleBoard();
  $('practice-override-button').addEventListener('click', () => {
    if (isCustomPracticeMode()) overrideCustomAnswer();
    else handleOverrideClick();
  });
  $('practice-struggling-button').addEventListener('click', handleStrugglingButtonClick);
  $('practice-drill-next-button').addEventListener('click', startNextDeckSet);
  $('practice-drill-again-button').addEventListener('click', restartCustomDrill);
  $('practice-drill-back-button').addEventListener('click', leaveCustomDrill);
  $('practice-edit-button').addEventListener('click', () => {
    const practiceWord = findEditablePracticeWord();
    const word = practiceWord && state.words.find(stored => stored.id === practiceWord.id);
    if (!word) return;
    openWordSheet(word);
    startWordEdit();
  });
  $('practice-delete-button').addEventListener('click', () => {
    const word = findCurrentPracticeWord();
    if (word) askDeleteWord(word, () => deleteWordEverywhere(word.id));
  });
  $('practice-restart-button').addEventListener('click', restartFsrsSession);
  $('practice-shuffle-button').addEventListener('click', toggleShuffle);
  $('practice-round-hard-button').addEventListener('click', () => handleRoundDrillClick('hard'));
  $('practice-round-hard-medium-button').addEventListener('click', () => handleRoundDrillClick('hard-medium'));
  $('practice-round-repeat-button').addEventListener('click', () => handleRoundDrillClick('all'));
  $('practice-done-action-button').addEventListener('click', event => choosePracticeMode(event.currentTarget.dataset.mode));
  $('practice-round-next-button').addEventListener('click', handleRoundNextClick);
  $('practice-round-finish-button').addEventListener('click', handleRoundFinishClick);

  // Правила
  $('rules-q').addEventListener('input', event => {
    ui.rules.q = event.target.value;
    renderRules();
  });
  // toggle does not bubble; the capture listener on the list sees every <details>.
  $('rules-list').addEventListener('toggle', event => {
    const detailsElement = event.target;
    if (!(detailsElement instanceof HTMLDetailsElement) || normalise(ui.rules.q)) return;   // while searching, all are forced open
    if (detailsElement.open) ui.rules.open.add(detailsElement.dataset.key);
    else ui.rules.open.delete(detailsElement.dataset.key);
  }, true);

  // Фрази
  $('phrase-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const nl = form.elements.nl.value.trim();
    const uk = form.elements.uk.value.trim();
    if (!nl || !uk) {
      (nl ? form.elements.uk : form.elements.nl).focus();
      return;
    }
    const body = { nl, uk };
    const context = form.elements.context.value.trim();
    if (context) body.context = context;
    act(async () => {
      await api.addPhrase(body);
      form.reset();
      form.elements.nl.focus();
    }, ['phrases']);
  });
  $('phrases-list').addEventListener('click', event => {
    const button = event.target.closest('button[data-act="pdel"]');
    if (!button) return;
    const id = Number(button.dataset.id);
    if (isArmed('phrase', id)) {
      ui.armed = null;
      renderPhrases();
      act(() => api.deletePhrase(id), ['phrases']);
    } else {
      ui.armed = { kind: 'phrase', id };
      renderPhrases();
    }
  });

  // Порядок слів
  const rulesBox = $('word-order-rules');
  document.addEventListener('click', event => {
    if (rulesBox.open && !rulesBox.contains(event.target)) rulesBox.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && rulesBox.open && rulesBox.contains(document.activeElement)) {
      rulesBox.open = false;
      $('word-order-rules-summary').focus();
    }
  });
  $('word-order-rules-list').addEventListener('change', handleWordOrderRulesChange);
  $('word-order-rules-all').addEventListener('click', () => setWordOrderRules(WORD_ORDER_RULES));
  $('word-order-rules-none').addEventListener('click', () => setWordOrderRules([]));
  $('word-order-pile').addEventListener('click', handleWordOrderPileClick);
  $('word-order-answer').addEventListener('click', handleWordOrderAnswerClick);
  $('word-order-check').addEventListener('click', handleWordOrderCheck);
  $('word-order-skip').addEventListener('click', handleWordOrderSkip);
  $('word-order-next').addEventListener('click', handleWordOrderNext);
  $('word-order-retry').addEventListener('click', handleWordOrderRetry);
  $('word-order-repeat').addEventListener('click', handleWordOrderRepeat);
  $('word-order-more').addEventListener('click', handleWordOrderMore);
  $('word-order-generate').addEventListener('click', handleWordOrderGenerate);
  $('rule-quiz-rules-list').addEventListener('change', handleRuleQuizRulesChange);
  $('rule-quiz-rules-all').addEventListener('click', () => setRuleQuizRules(null));
  $('rule-quiz-rules-none').addEventListener('click', () => setRuleQuizRules([]));
  $('rule-quiz-start').addEventListener('click', startRuleQuizSet);
  $('rule-quiz-more').addEventListener('click', startRuleQuizSet);
  $('rule-quiz-back').addEventListener('click', () => {
    ui.ruleQuiz.status = 'setup';
    loadRuleQuizOverview();
  });
  $('rule-quiz-form').addEventListener('submit', event => {
    event.preventDefault();
    submitRuleQuizAnswer($('rule-quiz-input').value, false);
  });
  $('rule-quiz-options').addEventListener('click', event => {
    const option = event.target.closest('button[data-option]');
    if (option) submitRuleQuizAnswer(option.dataset.option, false);
  });
  $('rule-quiz-skip').addEventListener('click', () => submitRuleQuizAnswer('', true));
  $('rule-quiz-next').addEventListener('click', showNextRuleQuizExercise);
  $('word-order-import-button').addEventListener('click', () => $('word-order-file').click());
  $('word-order-file').addEventListener('change', handleWordOrderImport);
  $('word-order-list').addEventListener('click', handleWordOrderListClick);
}

// ---------- 8 · Offline: outbox, banner, warm-up (docs/OFFLINE_ARCHITECTURE.md §3.1, §3.3, §3.5, §3.6) ----------

const GRADES_URL = '/api/practice/grades';
const DRILL_ANSWERS_URL = '/api/practice/drill-answers';
const OUTBOX_RETRY_MS = 30 * 1000;
const WARM_UP_MIN_GAP_MS = 10 * 60 * 1000;
const WARM_UP_STORAGE_KEY = 'dutch-warm-up-at';
const MAX_FLUSH_PASSES = 3;

// pendingCount: answers in the outbox (counted in the store); isFlushing: a flush is running; needsLogin: the last flush
// met a 401.
const outbox = { pendingCount: 0, isFlushing: false, needsLogin: false };
let runningFlushNow = null;
// Resolves once the stored outbox size is known (the first reads wait for it).
const outboxReady = offlineStore.count().then(count => { outbox.pendingCount = count; }).catch(() => {});
let lastWarmUpAt = 0;
try { lastWarmUpAt = Number(localStorage.getItem(WARM_UP_STORAGE_KEY)) || 0; } catch { /* storage blocked */ }

function isDeviceOffline() {
  return navigator.onLine === false;
}

// True when the phone is online and the last request reached the server.
function isConnected() {
  return !isDeviceOffline() && !api.isNetworkDown();
}

// New answers go to the outbox while offline, while older ones wait there or are being sent (so they are replayed in order).
function shouldQueueAnswers() {
  return isDeviceOffline() || outbox.pendingCount > 0 || outbox.isFlushing;
}

// Puts an answer in the outbox and, when the phone is online, tries to send the outbox at once.
async function queueOfflineAnswer(kind, url, body) {
  await offlineStore.enqueue({ kind, url, body, created_at: Date.now(), attempts: 0 });
  outbox.pendingCount = await offlineStore.count().catch(() => outbox.pendingCount + 1);
  renderOfflineBanner();
  if (!isDeviceOffline()) flushOutboxNow();
}

// Sends the outbox in order (offline-store.js); entries added while it runs are sent too. A second call while a flush runs
// gets the running one. While it runs, new answers queue (isFlushing). Afterwards the banner and, when anything was sent,
// the words and statistics are refreshed. Returns { sent, dropped, remaining, needsLogin }.
function flushOutboxNow() {
  if (runningFlushNow) return runningFlushNow;
  outbox.isFlushing = true;
  runningFlushNow = (async () => {
    await outboxReady;
    const total = { sent: 0, dropped: 0, remaining: 0, needsLogin: false };
    for (let pass = 0; pass < MAX_FLUSH_PASSES; pass += 1) {
      if (await offlineStore.count() === 0) break;
      const result = await flushOutbox({
        store: await getOfflineStore(),
        post: api.postWithoutRedirect,
        onProgress: ({ remaining }) => { outbox.pendingCount = remaining; renderOfflineBanner(); },
      });
      total.sent += result.sent;
      total.dropped += result.dropped;
      total.remaining = result.remaining;
      total.needsLogin = result.needsLogin;
      if (result.remaining > 0) break;
    }
    outbox.pendingCount = await offlineStore.count().catch(() => total.remaining);
    total.remaining = outbox.pendingCount;
    outbox.needsLogin = total.needsLogin && outbox.pendingCount > 0;
    return total;
  })().then(total => {
    outbox.isFlushing = false;
    runningFlushNow = null;
    renderOfflineBanner();
    if (total.dropped) notice(formatDroppedNotice(total.dropped));
    if (total.sent) refreshAfterSync();
    return total;
  }, error => {
    outbox.isFlushing = false;
    runningFlushNow = null;
    throw error;
  });
  return runningFlushNow;
}

// The answers reached the server: the schedule changed, so the words and the pages built from them are read again.
function refreshAfterSync() {
  refresh(['words', 'topics']).catch(() => {});
  if (ui.tab === 'stats') loadStats();
  if (ui.tab === 'home') loadHome();
}

// True when the server may be read for the practice: the phone is online and the outbox is empty (or was just sent).
async function isReadyForLiveRead() {
  if (isDeviceOffline()) return false;
  await outboxReady;
  if (outbox.pendingCount === 0 && !outbox.isFlushing) return true;
  return (await flushOutboxNow()).remaining === 0;
}

// The thin line under the header: offline, answers waiting, or login needed (formatOfflineBanner).
function renderOfflineBanner() {
  const view = formatOfflineBanner({
    isOnline: isConnected(),
    pendingCount: outbox.pendingCount,
    cacheTime: api.getLastOfflineCacheTime(),
    needsLogin: outbox.needsLogin,
  });
  $('offline-banner').hidden = !view;
  if (!view) return;
  $('offline-banner-text').textContent = view.text;
  $('offline-banner-send').hidden = !view.showSendButton;
  $('offline-banner-login').hidden = !view.showLoginLink;
}

// In the background, reads the lists the tabs use so the service worker keeps them for reading offline, and keeps the
// spare words of both practices on the phone. At most once every 10 minutes; errors are ignored.
async function warmUpOfflineData() {
  if (isDeviceOffline() || Date.now() - lastWarmUpAt < WARM_UP_MIN_GAP_MS) return;
  lastWarmUpAt = Date.now();
  try { localStorage.setItem(WARM_UP_STORAGE_KEY, String(lastWarmUpAt)); } catch { /* storage blocked */ }
  const quietly = request => request.catch(() => null);
  await Promise.all([
    api.listWords(), api.listTopics(), api.listRules(), api.listPatterns(), api.listPhrases(), api.listTexts(),
    api.getDeckWordCatalog(), api.getPracticeStats(), api.getStats(), api.getActivity(ui.stats.period),
  ].map(quietly));
  // The next words of both practices, so either one can start offline even when no set was opened today.
  const sessionId = readSessionId();
  await Promise.all(['new', 'review'].map(kind => loadSpareWords(sessionId, kind)));
  const deckList = await quietly(api.listDecks());
  for (const deck of deckList || []) {
    const detail = await quietly(api.getDeck(deck.id));
    const ids = (detail?.words || []).map(word => word.id);
    if (ids.length) await quietly(api.getDrillWords(ids));
  }
}

// Registers the service worker after the page loaded; a failure is ignored (the app works without it).
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

// Logout: the worker's stored answers and the phone's outbox and snapshots are deleted first. Unsent answers are asked about.
function bindLogout() {
  const form = document.querySelector('.profile-logout');
  if (!form) return;
  const finishLogout = async () => {
    try { navigator.serviceWorker?.controller?.postMessage({ type: 'clear-data' }); } catch { /* no worker */ }
    try { await window.caches?.delete('api-v1'); } catch { /* no cache storage */ }
    try {
      await offlineStore.clear();
      await offlineStore.clearSnapshots();
    } catch { /* storage unavailable */ }
    form.submit();
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    let unsentCount = 0;
    try { unsentCount = await offlineStore.count(); } catch { /* storage unavailable */ }
    if (unsentCount > 0) {
      askConfirm({ title: 'Вийти?', text: formatUnsentLogoutText(unsentCount), onConfirm: finishLogout });
      return;
    }
    await finishLogout();
  });
}

// Everything the offline support needs at start: the worker, the banner, the outbox flush triggers, the logout.
function bindOfflineSupport() {
  registerServiceWorker();
  bindLogout();
  $('offline-banner-send').addEventListener('click', () => { flushOutboxNow(); });
  window.addEventListener('offline', renderOfflineBanner);
  window.addEventListener('online', () => {
    renderOfflineBanner();
    flushOutboxNow();
    warmUpOfflineData();
    if (ui.fsrs.status === 'offline' && ui.tab === 'practice') ensureFsrsSession();
  });
  // Answers still waiting are tried again every 30 s while the phone is online.
  setInterval(() => {
    if (outbox.pendingCount > 0 && !isDeviceOffline()) flushOutboxNow();
  }, OUTBOX_RETRY_MS);
  outboxReady.then(() => {
    renderOfflineBanner();
    if (outbox.pendingCount > 0 && !isDeviceOffline()) flushOutboxNow();
  });
}

// ---------- 7 · Колоди ----------

// The decks tab. view: list | picker | form. list: the decks of GET /api/decks (status idle | loading | ready | failed).
// catalog: the word catalog of the last picker load: { words, rows (Map id -> row), visibleIds, order, sortedBy }.
// A row ({ word, li, checkbox, wordText, badge, last }) is built once per word and updated in place on a reload, so
// the scroll and the focus stay; filters toggle hidden and placeRows moves only the rows out of place. selected: the ids
// chosen, in the order chosen. editingId: the deck being changed (null for a new one). draft: name and description typed
// on the form, kept while the picker is open. filter / sort / query: the picker's current choice (reset on every start).
// busy: a practice or an edit is loading (the deck cards wait); the picker's add button waits for catalogStatus ready.
const DECK_MAX_WORDS = 1000;
const decks = {
  view: 'list', status: 'idle', list: [], editingId: null,
  catalog: null, catalogStatus: 'idle',
  selected: new Set(), query: '', filter: 'all', chapter: 'all', sort: 'alpha',
  draft: { name: '', description: '' }, busy: false,
};

// A new element with its text set by textContent (no HTML strings in this section).
function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Today's calendar date in the practice time zone, 'YYYY-MM-DD'.
function amsterdamToday() {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  } catch {
    return '';
  }
}

function setDeckMessage(text) {
  $('decks-message').textContent = text;
}

function renderDecks() {
  $('decks-list-view').hidden = decks.view !== 'list';
  $('decks-picker-view').hidden = decks.view !== 'picker';
  $('decks-form').hidden = decks.view !== 'form';
  if (decks.view === 'list') renderDeckList();
  if (decks.view === 'form') renderDeckForm();
}

function renderDeckList() {
  $('decks-list').replaceChildren(...decks.list.map(buildDeckCard));
  $('form-decks-list').replaceChildren(...FORM_DECKS.map(buildFormDeckCard), buildArticleDeckCard());
  syncDeckButtons();
  const loaded = decks.status === 'ready';
  $('decks-empty').hidden = !loaded || decks.list.length > 0;
  if (decks.status === 'loading') setDeckMessage('Завантаження…');
  else if (decks.status === 'failed') setDeckMessage('Колоди не завантажено. Спробуйте ще раз.');
  else setDeckMessage('');
}

// The deck cards' buttons wait while a practice or an edit loads; «Практикувати» needs words in the deck.
function syncDeckButtons() {
  for (const button of $('decks-list').querySelectorAll('button[data-act]')) {
    const deck = decks.list.find(item => item.id === Number(button.dataset.id));
    button.disabled = decks.busy || (button.dataset.act === 'practice' && !deck?.word_count);
  }
}

function setDeckBusy(isBusy) {
  decks.busy = isBusy;
  syncDeckButtons();
}

function deckActionButton(label, act, id, className = '') {
  const button = el('button', label, className);
  button.type = 'button';
  button.dataset.act = act;
  button.dataset.id = String(id);
  return button;
}

// A ready-made form deck: always there, practised only (its forms come with the app).
function buildFormDeckCard(deck) {
  const item = el('li', '', 'deck-card');
  item.append(el('h3', deck.name, 'deck-card__name'));
  item.append(el('p', deck.description, 'muted deck-card__description'));
  item.append(el('p', formatFormDeckCount(deck.cards.length), 'muted deck-card__count'));
  const actions = el('div', '', 'deck-card__actions');
  const button = el('button', 'Практикувати', 'primary');
  button.type = 'button';
  button.dataset.formDeck = deck.id;
  actions.append(button);
  item.append(actions);
  return item;
}

// The de/het exercise in Колоди: it has no words of its own, it is practised in the Практика art mode.
function buildArticleDeckCard() {
  const item = el('li', '', 'deck-card');
  item.append(el('h3', 'Артикль: de чи het', 'deck-card__name'));
  const actions = el('div', '', 'deck-card__actions');
  const button = el('button', 'Практикувати', 'primary');
  button.type = 'button';
  button.addEventListener('click', openArticlePractice);
  actions.append(button);
  item.append(actions);
  return item;
}

function practiceFormDeck(deckId) {
  const deck = FORM_DECKS.find(item => item.id === deckId);
  if (!deck) return;
  decks.view = 'list';
  startCustomDrill({ title: deck.name, words: buildFormDrillWords(deck), returnTo: 'decks', formDeck: deck });
}

function buildDeckCard(deck) {
  const item = el('li', '', 'deck-card');
  item.append(el('h3', deck.name, 'deck-card__name'));
  if (deck.description) item.append(el('p', deck.description, 'muted deck-card__description'));
  item.append(el('p', formatDeckWordCount(deck.word_count), 'muted deck-card__count'));
  if (!deck.word_count) item.append(el('p', 'Колода порожня', 'muted deck-card__hint'));
  const progress = deck.word_count ? readDeckDone(deck.id) : { sets: 0 };
  if (progress.sets) item.append(el('p', `Пройдено наборів: ${progress.sets} · далі набір ${progress.sets + 1}`, 'muted deck-card__hint'));
  const actions = el('div', '', 'deck-card__actions');
  actions.append(
    deckActionButton('Практикувати', 'practice', deck.id, 'primary'),
    ...(progress.sets ? [deckActionButton('Спочатку', 'restart', deck.id)] : []),
    deckActionButton('Змінити', 'edit', deck.id),
    deckActionButton('Видалити', 'delete', deck.id),
  );
  item.append(actions);
  return item;
}

async function loadDeckList() {
  const first = decks.status !== 'ready';
  if (first) decks.status = 'loading';
  try {
    const next = await api.listDecks();
    const changed = JSON.stringify(next) !== JSON.stringify(decks.list);
    decks.list = next;
    decks.status = 'ready';
    if (!changed && !first) return;
  } catch (error) {
    decks.status = 'failed';
    notice(error.message || 'Не вдалося завантажити колоди');
  }
  renderDecks();
  if (ui.tab === 'learn') renderLearnDecks();
}

function handleDeckListClick(event) {
  const button = event.target.closest('button[data-act]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const deck = decks.list.find(item => item.id === id);
  if (!deck) return;
  if (button.dataset.act === 'practice') practiceDeck(deck);
  else if (button.dataset.act === 'restart') {
    clearDeckDone(id);
    renderDeckList();
  } else if (button.dataset.act === 'edit') editDeck(id);
  else if (button.dataset.act === 'delete') confirmDeleteDeck(deck);
}

// «Практикувати»: the deck's word ids, the practice words of them, then the custom drill. «Назад» there returns here.
// Deck progress: the words of the sets finished so far, kept per deck on this device.
function deckDoneKey(deckId) { return `deckDone:${deckId}`; }

function readDeckDone(deckId) {
  try {
    const saved = JSON.parse(localStorage.getItem(deckDoneKey(deckId)) || 'null');
    // Anything odd in the stored value (a hand edit, an old format) counts as no progress.
    if (saved && Array.isArray(saved.ids) && saved.ids.every(Number.isInteger)
      && Number.isInteger(saved.sets) && saved.sets > 0 && saved.sets <= 1000) return saved;
  } catch { /* storage unavailable or damaged */ }
  return { ids: [], sets: 0 };
}

function clearDeckDone(deckId) {
  try { localStorage.removeItem(deckDoneKey(deckId)); } catch { /* storage unavailable */ }
}

// A set was finished: remember its words. The last set of the deck clears the progress, the next start is set 1.
function saveDeckSetDone(deckSets) {
  if (!deckSets?.deckId || deckSets.markedIndex === deckSets.index) return;
  deckSets.markedIndex = deckSets.index;
  const saved = readDeckDone(deckSets.deckId);
  const ids = new Set(saved.ids);
  for (const word of deckSets.sets[deckSets.index]) ids.add(word.id);
  if (deckSets.index + 1 >= deckSets.sets.length) {
    clearDeckDone(deckSets.deckId);
    return;
  }
  try {
    localStorage.setItem(deckDoneKey(deckSets.deckId), JSON.stringify({ ids: [...ids], sets: saved.sets + 1 }));
  } catch { /* storage unavailable: progress lasts this visit only */ }
}

async function practiceDeck(deck) {
  if (decks.busy || !deck.word_count) return;
  const startTab = ui.tab;
  setDeckBusy(true);
  try {
    const { words: deckWords } = await api.getDeck(deck.id);
    const ids = deckWords.map(word => word.id);
    if (!ids.length) {
      notice('У колоді немає слів');
      return;
    }
    const { words } = await api.getDrillWords(ids);
    if (!words.length) {
      notice('Слів колоди вже немає');
      return;
    }
    // The learner went to another tab while the words loaded: the drill does not start, and the tab is not changed.
    if (ui.tab !== startTab) return;
    decks.view = 'list';
    const returnTo = startTab === 'learn' ? 'learn' : 'decks';
    // Sets of ten, hard words first; the catalog difficulty counts the deck drills too, so the order follows them.
    const drillWordById = new Map(words.map(word => [word.id, word]));
    const usable = deckWords.filter(word => drillWordById.has(word.id));
    // Sets finished earlier are skipped, so closing the app does not send the learner back to set 1.
    const saved = readDeckDone(deck.id);
    let done = new Set(saved.ids);
    let before = saved.sets;
    if (usable.every(word => done.has(word.id))) { clearDeckDone(deck.id); done = new Set(); before = 0; }
    const remaining = usable.filter(word => !done.has(word.id));
    const sets = planDeckSets(remaining).map(set => set.map(word => drillWordById.get(word.id)));
    startDeckSet({ name: deck.name, deckId: deck.id, sets, index: 0, before }, { returnTo, source: 'deck' });
    focusTabHeading();
  } catch (error) {
    notice(error.message || 'Помилка');
  } finally {
    setDeckBusy(false);
  }
}

// A new deck's picker starts fresh: nothing selected, the filter «Усі», every chapter, an empty search and the default
// sort.
function resetPickerChoice() {
  decks.query = '';
  decks.filter = 'all';
  decks.chapter = 'all';
  decks.sort = 'alpha';
}

function startNewDeck() {
  decks.editingId = null;
  decks.selected = new Set();
  decks.draft = { name: '', description: '' };
  resetPickerChoice();
  openPicker();
}

// «Змінити»: the deck's words are checked in the picker (filter «Усі»); the form's name and description come from the deck.
async function editDeck(id) {
  if (decks.busy) return;
  const startTab = ui.tab;
  setDeckBusy(true);
  try {
    const deck = await api.getDeck(id);
    if (ui.tab !== startTab) return;
    decks.editingId = id;
    decks.selected = new Set(deck.words.map(word => word.id));
    decks.draft = { name: deck.name, description: deck.description || '' };
    resetPickerChoice();
    openPicker();
  } catch (error) {
    notice(error.message || 'Помилка');
  } finally {
    setDeckBusy(false);
  }
}

function confirmDeleteDeck(deck) {
  askConfirm({
    title: 'Видалити колоду?',
    text: `Колоду "${deck.name}" буде видалено. Слова й розклад повторень не зміняться.`,
    onConfirm: () => deleteDeckNow(deck.id),
  });
}

async function deleteDeckNow(id) {
  try {
    await api.deleteDeck(id);
    clearDeckDone(id); // a new deck may reuse this id; it must not inherit the saved progress
  } catch (error) {
    notice(error.message || 'Не вдалося видалити колоду');
    return;
  }
  await loadDeckList();
}

// ----- picker -----

function openPicker() {
  decks.view = 'picker';
  $('decks-search').value = decks.query;
  $('decks-sort').value = decks.sort;
  $('decks-chapter').value = decks.chapter;
  renderDecks();
  applyPicker();   // the rows of the last load, if any, show the current selection while the catalog reloads
  loadCatalog();
}

// Loads the catalog and builds its rows; the selection and the filters carry over. A reload while the picker is open
// keeps the rows on screen until the new ones are ready.
async function loadCatalog() {
  const hadRows = decks.catalog !== null;
  if (!hadRows) setCatalogMessage('Завантаження слів…');
  decks.catalogStatus = 'loading';
  updateSelectionUi();
  try {
    const { words } = await api.getDeckWordCatalog();
    buildCatalog(words);
    decks.catalogStatus = 'ready';
  } catch (error) {
    decks.catalogStatus = 'failed';
    setCatalogMessage('Слова не завантажено. Спробуйте ще раз.');
    updateSelectionUi();
    notice(error.message || 'Помилка');
    return;
  }
  applyPicker();
}

function setCatalogMessage(text) {
  $('decks-catalog-message').textContent = text;
}

// One catalog row: a label with a checkbox, so the whole row toggles (≥44px). Built once per word.
function createCatalogRow(id) {
  const li = el('li', '', 'deck-row');
  const label = el('label', '', 'deck-row__label');
  const checkbox = el('input', '', 'deck-row__check');
  checkbox.type = 'checkbox';
  checkbox.dataset.id = String(id);
  const text = el('span', '', 'deck-row__text');
  const wordText = el('span', '', 'deck-row__word');
  const meta = el('span', '', 'deck-row__meta');
  const badge = el('span');
  const last = el('span', '', 'muted');
  meta.append(badge, last);
  text.append(wordText, meta);
  label.append(checkbox, text);
  li.append(label);
  return { word: null, li, checkbox, wordText, badge, last };
}

function fillCatalogRow(row, word, today) {
  row.word = word;
  row.wordText.textContent = formatDeckWordLabel(word);
  row.badge.textContent = formatDifficultyLabel(word.difficulty);
  row.badge.className = `difficulty-badge difficulty-badge--${word.difficulty ?? 'new'}`;
  row.last.textContent = formatLastPracticed(word.last_practiced_on, today);
}

// The rows of a load. Rows of words already on screen are updated in place; new ones are added at the end, and words
// that are gone leave. The order is set by applyPicker.
function buildCatalog(words) {
  const today = amsterdamToday();
  const previous = decks.catalog?.rows ?? new Map();
  const rows = new Map();
  const list = $('decks-catalog');
  for (const word of words) {
    let row = previous.get(word.id);
    if (!row) {
      row = createCatalogRow(word.id);
      list.append(row.li);
    }
    fillCatalogRow(row, word, today);
    rows.set(word.id, row);
  }
  for (const [id, row] of previous) {
    if (!rows.has(id)) row.li.remove();
  }
  decks.catalog = { words, rows, visibleIds: new Set(), order: [], sortedBy: null };
  renderChapterOptions(words);
}

// «Глава»: every chapter the words have, then «без глави». A chosen chapter that no word has any more falls back to
// «усі глави».
function renderChapterOptions(words) {
  const chapters = listCatalogChapters(words);
  const select = $('decks-chapter');
  const options = [new Option('усі глави', 'all')];
  for (const chapter of chapters) {
    options.push(new Option(chapter === 'none' ? 'без глави' : `глава ${chapter}`, chapter));
  }
  select.replaceChildren(...options);
  if (decks.chapter !== 'all' && !chapters.includes(decks.chapter)) decks.chapter = 'all';
  select.value = decks.chapter;
}

// Puts the rows in the given order. Only a row out of place moves, so the others keep their focus and scroll.
function placeCatalogRows(order, rows) {
  const list = $('decks-catalog');
  let previous = null;
  for (const word of order) {
    const { li } = rows.get(word.id);
    const expected = previous ? previous.nextSibling : list.firstChild;
    if (li !== expected) {
      if (previous) previous.after(li);
      else list.prepend(li);
    }
    previous = li;
  }
}

// Shows the rows that match the filters (hidden on the others), syncs the checkboxes and the sticky bar. The order is
// computed once per load and sort.
function applyPicker() {
  const catalog = decks.catalog;
  if (!catalog) {
    updateSelectionUi();
    return;
  }
  const visible = filterCatalog({
    words: catalog.words, query: decks.query, filter: decks.filter, chapter: decks.chapter, selectedIds: decks.selected,
  });
  const visibleIds = new Set(visible.map(word => word.id));
  catalog.visibleIds = visibleIds;
  if (catalog.sortedBy !== decks.sort) {
    catalog.order = sortCatalog(catalog.words, decks.sort);
    catalog.sortedBy = decks.sort;
    placeCatalogRows(catalog.order, catalog.rows);
  }
  for (const [id, row] of catalog.rows) {
    row.li.hidden = !visibleIds.has(id);
    row.checkbox.checked = decks.selected.has(id);
  }
  if (decks.catalogStatus === 'ready') {
    setCatalogMessage(catalog.words.length && !visible.length ? 'Нічого не знайдено.' : '');
  }
  updateSelectionUi();
}

// «Додати слова» waits until the catalog has loaded: the form needs its rows.
function updateSelectionUi() {
  const count = decks.selected.size;
  $('decks-selected-count').textContent = formatSelectedCount(count);
  $('decks-add-button').disabled = count === 0 || decks.catalogStatus !== 'ready';
  for (const button of $('decks-filters').querySelectorAll('button[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === decks.filter));
  }
}

function cancelPicker() {
  decks.view = 'list';
  decks.editingId = null;
  decks.selected = new Set();
  decks.draft = { name: '', description: '' };
  renderDecks();
}

function openForm() {
  if (!decks.selected.size || decks.catalogStatus !== 'ready') return;
  // A word deleted meanwhile has no row any more: it leaves the selection, so the form never counts a missing row.
  const rowIds = decks.catalog ? decks.catalog.rows : new Map();
  decks.selected = new Set([...decks.selected].filter(id => rowIds.has(id)));
  updateSelectionUi();
  if (!decks.selected.size) return;
  if (decks.selected.size > DECK_MAX_WORDS) {
    notice(`Колода може мати не більше ${DECK_MAX_WORDS} слів`);
    return;
  }
  decks.view = 'form';
  $('decks-name').value = decks.draft.name;
  $('decks-description').value = decks.draft.description;
  $('decks-form-title').textContent = decks.editingId ? 'Змінити колоду' : 'Нова колода';
  $('decks-save').textContent = decks.editingId ? 'Зберегти' : 'Створити колоду';
  $('decks-form-msg').textContent = '';
  renderDecks();
  $('decks-name').focus();
}

// «Назад» on the form: the typed name and description are kept, the selection too.
function backToPicker() {
  decks.draft = { name: $('decks-name').value, description: $('decks-description').value };
  decks.view = 'picker';
  renderDecks();
  applyPicker();
}

// ----- confirmation form -----

function renderDeckForm() {
  const catalogRows = decks.catalog ? decks.catalog.rows : new Map();
  const items = [];
  for (const id of decks.selected) {
    const row = catalogRows.get(id);
    if (!row) continue;
    const item = el('li', '', 'deck-form-word');
    item.append(el('span', formatDeckWordLabel(row.word), 'deck-form-word__text'));
    const remove = el('button', '', 'del');
    remove.append(createCloseIcon());
    remove.type = 'button';
    remove.dataset.act = 'remove';
    remove.dataset.id = String(id);
    remove.setAttribute('aria-label', `Прибрати слово ${row.word.nl}`);
    item.append(remove);
    items.push(item);
  }
  $('decks-form-words').replaceChildren(...items);
  // The count is of the rows listed, so it never names words that have no row.
  $('decks-form-count').textContent = formatDeckWordCount(items.length);
  $('decks-save').disabled = decks.selected.size === 0 || decks.busy;
}

function handleFormWordClick(event) {
  const button = event.target.closest('button[data-act="remove"]');
  if (!button) return;
  decks.selected = toggleSelected(decks.selected, Number(button.dataset.id));
  renderDeckForm();
}

async function saveDeck(event) {
  event.preventDefault();
  if (decks.busy) return;
  const message = $('decks-form-msg');
  const name = $('decks-name').value.trim();
  const description = $('decks-description').value.trim();
  if (!name) {
    message.textContent = 'Введіть назву колоди.';
    message.className = 'msg bad';
    $('decks-name').focus();
    return;
  }
  if (!decks.selected.size) {
    message.textContent = 'Оберіть хоча б одне слово.';
    message.className = 'msg bad';
    return;
  }
  const body = { name, word_ids: [...decks.selected] };
  // An edit sends the description even when empty, so it can be cleared; a new deck sends it only when there is one.
  if (decks.editingId || description) body.description = description;
  decks.busy = true;
  $('decks-save').disabled = true;
  try {
    if (decks.editingId) await api.updateDeck(decks.editingId, body);
    else await api.createDeck(body);
  } catch (error) {
    message.textContent = error.message || 'Не вдалося зберегти колоду';
    message.className = 'msg bad';
    return;
  } finally {
    decks.busy = false;
    $('decks-save').disabled = decks.selected.size === 0;
  }
  decks.view = 'list';
  decks.editingId = null;
  decks.selected = new Set();
  decks.draft = { name: '', description: '' };
  message.textContent = '';
  message.className = 'msg';
  await loadDeckList();
  notice('Колоду збережено');
}

// Live changes: the deck list refetches on a 'decks', 'words' or 'all' change (a deleted word changes a deck's count);
// the picker's catalog only on a 'words' or 'all' change.
function refreshDecksLive(collection) {
  if (['decks', 'words', 'all'].includes(collection)) loadDeckList();
  if (['words', 'all'].includes(collection) && decks.view === 'picker' && decks.catalogStatus === 'ready') loadCatalog();
}

function bindDeckEvents() {
  $('decks-create-button').addEventListener('click', startNewDeck);
  $('decks-list').addEventListener('click', handleDeckListClick);
  $('form-decks-list').addEventListener('click', event => {
    const button = event.target.closest('button[data-form-deck]');
    if (button) practiceFormDeck(button.dataset.formDeck);
  });
  $('decks-search').addEventListener('input', event => {
    decks.query = event.target.value;
    applyPicker();
  });
  $('decks-filters').addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    decks.filter = button.dataset.filter;
    applyPicker();
  });
  $('decks-chapter').addEventListener('change', event => {
    decks.chapter = event.target.value;
    applyPicker();
  });
  $('decks-sort').addEventListener('change', event => {
    decks.sort = event.target.value;
    applyPicker();
  });
  $('decks-catalog').addEventListener('change', event => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || !box.dataset.id) return;
    decks.selected = toggleSelected(decks.selected, Number(box.dataset.id));
    applyPicker();
  });
  $('decks-select-visible').addEventListener('click', () => {
    if (!decks.catalog) return;
    decks.selected = selectVisible(decks.selected, decks.catalog.visibleIds);
    applyPicker();
  });
  $('decks-clear-selection').addEventListener('click', () => {
    decks.selected = clearSelected();
    applyPicker();
  });
  $('decks-picker-cancel').addEventListener('click', cancelPicker);
  $('decks-add-button').addEventListener('click', openForm);
  $('decks-form').addEventListener('submit', saveDeck);
  $('decks-form-back').addEventListener('click', backToPicker);
  $('decks-form-words').addEventListener('click', handleFormWordClick);
}

// ---------- start ----------

// Shuffle mode puts a batch in random order; without it, the server's order stays.
function orderWords(words) {
  return ui.isShuffleOn ? shuffle(words) : words;
}

function renderShuffleButton() {
  const button = $('practice-shuffle-button');
  button.setAttribute('aria-pressed', String(ui.isShuffleOn));
  button.title = ui.isShuffleOn ? 'Перемішування увімкнено' : 'Перемішування вимкнено';
}

// Turning shuffle on mixes the words still waiting behind the one on screen; turning it off keeps the order as it is.
function toggleShuffle() {
  ui.isShuffleOn = !ui.isShuffleOn;
  try { localStorage.setItem('shuffle', ui.isShuffleOn ? 'on' : 'off'); } catch { /* storage unavailable */ }
  if (ui.isShuffleOn) {
    for (const holder of [ui.fsrs, ui.custom]) {
      if (holder?.queue?.length > 1) holder.queue = [holder.queue[0], ...shuffle(holder.queue.slice(1))];
    }
  }
  renderShuffleButton();
  notice(ui.isShuffleOn ? 'Перемішування увімкнено' : 'Перемішування вимкнено');
}

function init() {
  try { ui.isShuffleOn = localStorage.getItem('shuffle') !== 'off'; } catch { /* storage unavailable */ }
  try {
    const savedPeriod = localStorage.getItem('statsPeriod');
    if (['day', 'week', 'month', 'year', 'all'].includes(savedPeriod)) ui.stats.period = savedPeriod;
  } catch { /* storage unavailable */ }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('theme'); } catch { /* storage unavailable */ }
  applyTheme(pickTheme(savedTheme, readThemeNames()));
  wordOrder.rules = loadWordOrderRules();
  buildWordOrderRuleList();
  renderWordOrderRules();
  bindEvents();
  bindDeckEvents();
  renderShuffleButton();
  bindOfflineSupport();
  legacySnapshotsMoved = moveLegacyPracticeSnapshots();
  let saved = 'home';
  try { saved = localStorage.getItem('tab') || 'home'; } catch { /* storage unavailable */ }
  showTab(saved);
  // The menu's pill follows its item when the menu changes size (rotation, a wider window, the font arriving).
  const nav = $('bottom-nav');
  const placePill = () => placeNavPill(nav, $('bottom-nav-pill'));
  if (typeof ResizeObserver === 'function') new ResizeObserver(placePill).observe(nav);
  document.fonts?.ready.then(placePill);
  refresh(ALL_KEYS)
    .finally(hideSplash)
    .then(() => warmUpOfflineData())
    .catch(error => { if (!error.offline) notice(error.message || 'Не вдалося завантажити дані'); });
  setTimeout(hideSplash, SPLASH_LONGEST_MS);
  api.subscribe(collection => {
    if (collection === 'word-order' || collection === 'all') refreshWordOrderIfNeeded();
    if (collection === 'word-order') return;
    refreshDecksLive(collection);
    if (collection === 'decks') return;
    refresh(KEYS_FOR[collection] || ALL_KEYS).catch(error => { if (!error.offline) notice(error.message || 'Помилка оновлення'); });
  });
}

init();
