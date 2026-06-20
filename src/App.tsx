import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import confetti from 'canvas-confetti'
import { speak, track, loadSettings, saveSettings, applySettings, getEvents, clearEvents, activeMsTotal, type Settings } from './lib/app'

const BRAND = '#1B5CFF'

/* ---------- icons ---------- */
const Trash = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6" /><path d="M18.5 6l-1 13a2 2 0 0 1-2 1.8H8.5a2 2 0 0 1-2-1.8L5.5 6" /><path d="M10 10.5v6M14 10.5v6" /></svg>
const Link = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" /></svg>
const Folder = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.2h9A1.5 1.5 0 0 1 21 9.7v8.8A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5V7.5Z" /></svg>
const Clip = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="2.5" width="8" height="4" rx="1.3" /><path d="M16 4.5h2A1.5 1.5 0 0 1 19.5 6v13A1.5 1.5 0 0 1 18 20.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5h2" /><path d="M8.5 11h7M8.5 15h4.5" /></svg>
/* 인라인 피드백 아이콘 (이모지 대체, currentColor 상속) */
const IcoBulb = () => <svg viewBox="0 0 24 24" fill="none" className="w-[19px] h-[19px] shrink-0 mt-px" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3Z" /></svg>
const IcoCheck = () => <svg viewBox="0 0 24 24" fill="none" className="w-[19px] h-[19px] shrink-0 mt-px" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
const IcoChat = () => <svg viewBox="0 0 24 24" fill="none" className="w-[19px] h-[19px] shrink-0 mt-px" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" /></svg>

/* ---------- data ---------- */
const STEPS = ['상황 제시', '직관 형성', '구조 시각화', '용어 매핑', '시험 연결']

type Opt = { t: string; correct?: boolean }
type Concept = {
  id: string; title: string; sub: string; tint: string; icon: ReactNode; done?: boolean; ready?: boolean
  situation?: { lead: string; note: string }
  intuition?: { q: string; options: Opt[]; reward: string }
  structure?: { lead: string; levels: { label: string; sub: string }[]; cap: string }
  mapping?: { lead: string; pairs: { i: string; term: string }[] }
  exam?: { q: string; options: Opt[]; right: string; wrong: string }
  recap?: string
}

const TRASH: Concept = {
  id: 'trash', title: '휴지통', sub: '집 쓰레기통으로 이해', tint: '#eef2ff', icon: <Trash />, ready: true,
  situation: { lead: '집 <b>쓰레기통</b>은 버려도 <b>다시 꺼낼 수</b> 있어요. 단, <b>비우기</b> 전까지만요. 또 너무 큰 물건이나 남의 집(USB·네트워크) 물건은 통을 <b>안 거치고</b> 바로 사라져요.', note: '컴퓨터의 휴지통도 똑같아요 — 지운 파일을 잠깐 담아두고 되살릴 수 있어요.' },
  intuition: { q: '방금 실수로 지운 파일, 어디서 되살릴 수 있을까요?', options: [{ t: '다시 만들어야 한다' }, { t: '휴지통에서 복원한다', correct: true }, { t: '영영 사라졌다' }], reward: '맞아요! 일반 삭제한 파일은 휴지통에 담겨 있어 되살릴 수 있어요.' },
  structure: { lead: '삭제부터 완전히 사라지기까지, 흐름은 이래요.', levels: [{ label: '지우면 가는 곳', sub: '임시 보관' }, { label: '되살리기', sub: '다시 꺼냄' }, { label: '영영 버리기', sub: '완전 삭제' }, { label: '바로 없애기', sub: '통 안 거침' }], cap: '일반 삭제는 휴지통行 · USB·네트워크·Shift+Delete는 즉시 완전 삭제' },
  mapping: { lead: '쉬운 말에 <b>진짜 용어</b>를 붙여 보세요. (용어를 탭하고, 칸을 탭)', pairs: [{ i: '지우면 가는 곳', term: '휴지통' }, { i: '되살리기', term: '복원' }, { i: '영영 버리기', term: '휴지통 비우기' }, { i: '바로 없애기', term: 'Shift+Delete' }] },
  exam: { q: '삭제했을 때 휴지통에 보관되는 것은?', options: [{ t: 'USB 메모리의 파일' }, { t: 'Shift+Delete로 지운 파일' }, { t: '하드디스크(C:)의 파일을 Delete로 지움', correct: true }, { t: '네트워크 드라이브의 파일' }], right: '정답! 하드디스크 파일을 Delete로 지우면 휴지통에 담겨요(되살리기 가능).', wrong: 'USB·네트워크·Shift+Delete는 통을 안 거치고 바로 사라져요. 하드디스크 일반 삭제만 휴지통行!' },
  recap: '휴지통=삭제 파일 임시 보관·복원 가능 / USB·네트워크 드라이브·Shift+Delete·용량 초과 = 즉시 완전 삭제',
}
const SHORTCUT: Concept = {
  id: 'shortcut', title: '바로 가기 아이콘', sub: '지름길로 이해', tint: '#eaf2ff', icon: <Link />, ready: true,
  situation: { lead: '<b>바로 가기</b>는 원본으로 가는 <b>지름길(분신)</b>일 뿐, 원본 그 자체가 아니에요. 그래서 바로 가기를 <b>지워도 원본은 그대로</b> 남아요. 아이콘 왼쪽 아래엔 작은 <b>화살표</b>가 붙어요.', note: '바로 가기는 “원본이 어디 있는지 알려주는 안내판”이라고 생각하면 쉬워요.' },
  intuition: { q: '바로 가기 아이콘을 삭제하면, 원본 파일은 어떻게 될까요?', options: [{ t: '함께 삭제된다' }, { t: '그대로 남아 있다', correct: true }, { t: '휴지통이 비워진다' }], reward: '맞아요! 바로 가기는 지름길일 뿐이라, 지워도 원본은 멀쩡해요.' },
  structure: { lead: '바로 가기를 이루는 요소는 이래요.', levels: [{ label: '지름길(분신)', sub: '연결' }, { label: '진짜 파일', sub: '원본' }, { label: '파일 형식', sub: '확장자' }, { label: '표시', sub: '아이콘' }], cap: '바로 가기는 원본을 가리키는 연결 · 삭제해도 원본은 유지' },
  mapping: { lead: '쉬운 말에 <b>진짜 용어</b>를 붙여 보세요.', pairs: [{ i: '지름길(분신)', term: '바로 가기' }, { i: '진짜 파일', term: '원본' }, { i: '파일 형식', term: '.lnk(확장자)' }, { i: '표시', term: '화살표 표시' }] },
  exam: { q: '바로 가기 아이콘에 대한 설명으로 옳지 않은 것은?', options: [{ t: '아이콘 왼쪽 아래에 화살표가 있다' }, { t: '확장자는 .lnk이다' }, { t: '하나의 원본에 여러 개를 만들 수 있다' }, { t: '삭제하면 원본도 함께 삭제된다', correct: true }], right: '정답! 그게 틀린 설명이에요 — 바로 가기를 지워도 원본은 그대로예요.', wrong: '다시 봐요. 화살표·.lnk·여러 개 가능은 모두 맞아요. 틀린 건 “원본도 삭제”예요.' },
  recap: '바로 가기=원본으로 가는 연결(.lnk·화살표) · 삭제해도 원본은 그대로 · 한 원본에 여러 개 가능',
}
const FOLDER: Concept = {
  id: 'folder', title: '파일과 폴더', sub: '서류와 서랍으로 이해', tint: '#eff6ff', icon: <Folder />, ready: true,
  situation: { lead: '<b>서류 한 장</b>이 <b>파일</b>이라면, 그 서류들을 종류별로 담는 <b>서랍</b>이 <b>폴더</b>예요. 서랍 안에 또 작은 서랍(<b>하위 폴더</b>)을 넣을 수도 있어요.', note: '폴더로 파일을 묶어 정리하면 찾기 쉬워져요.' },
  intuition: { q: '여러 파일을 종류별로 묶어 정리하려면 무엇에 넣을까요?', options: [{ t: '휴지통' }, { t: '폴더(서랍)', correct: true }, { t: '클립보드' }], reward: '맞아요! 파일을 묶는 서랍이 바로 폴더예요.' },
  structure: { lead: '파일과 폴더의 관계는 이래요.', levels: [{ label: '서류 한 장', sub: '자료' }, { label: '서류 담는 서랍', sub: '묶음' }, { label: '서랍 속 서랍', sub: '중첩' }], cap: '폴더 안에 파일·폴더를 넣어 정리 · 같은 위치에 같은 이름은 둘 수 없음' },
  mapping: { lead: '쉬운 말에 <b>진짜 용어</b>를 붙여 보세요.', pairs: [{ i: '서류 한 장', term: '파일' }, { i: '서류 담는 서랍', term: '폴더' }, { i: '서랍 속 서랍', term: '하위 폴더' }] },
  exam: { q: '한글 Windows의 파일·폴더에 대한 설명으로 옳지 않은 것은?', options: [{ t: '같은 폴더 안에 같은 이름의 폴더 2개를 만들 수 있다', correct: true }, { t: '폴더 안에 하위 폴더를 만들 수 있다' }, { t: '이름에 \\ / : * ? 등은 쓸 수 없다' }, { t: '파일은 자료의 묶음이다' }], right: '정답! 같은 위치엔 같은 이름을 둘 수 없어요 — 그래서 그게 틀린 설명이에요.', wrong: '다시 봐요. 하위 폴더 가능·특수문자 불가·파일=자료 묶음은 모두 맞아요. 틀린 건 “같은 이름 2개”.' },
  recap: '파일=자료 한 덩어리 · 폴더=파일을 묶는 공간(하위 폴더 가능) · 같은 위치에 같은 이름 X · \\ / : * ? " < > | 사용 불가',
}
const CLIPBOARD: Concept = {
  id: 'clipboard', title: '복사·잘라내기', sub: '잠깐 손에 들기로 이해', tint: '#ecfdf5', icon: <Clip />, ready: true,
  situation: { lead: '무언가를 옮길 때 <b>잠깐 손에 드는 것</b>이 클립보드예요. <b>복사</b>는 원본을 <b>그대로 두고</b> 사본을 들고, <b>잘라내기</b>는 원본을 <b>들어서 옮겨요.</b> 그리고 <b>붙여넣기</b>로 내려놓아요.', note: '클립보드엔 가장 최근에 복사·잘라낸 것 하나만 들어 있어요.' },
  intuition: { q: '글자를 복사(Ctrl+C)하면, 원래 글자는 어떻게 될까요?', options: [{ t: '사라진다' }, { t: '그대로 남는다', correct: true }, { t: '휴지통으로 간다' }], reward: '맞아요! 복사는 원본을 그대로 두고 사본만 만들어요. (잘라내기는 원본이 이동!)' },
  structure: { lead: '복사·잘라내기·붙여넣기의 차이는 이래요.', levels: [{ label: '그대로 두고 사본', sub: 'Ctrl+C' }, { label: '들어서 옮기기', sub: 'Ctrl+X' }, { label: '내려놓기', sub: 'Ctrl+V' }], cap: '복사=원본 유지 · 잘라내기=원본 이동 · 클립보드엔 최근 1개' },
  mapping: { lead: '쉬운 말에 <b>진짜 용어</b>를 붙여 보세요.', pairs: [{ i: '그대로 두고 사본', term: '복사(Ctrl+C)' }, { i: '들어서 옮기기', term: '잘라내기(Ctrl+X)' }, { i: '내려놓기', term: '붙여넣기(Ctrl+V)' }] },
  exam: { q: '복사·잘라내기에 대한 설명으로 옳지 않은 것은?', options: [{ t: 'Ctrl+C는 복사다' }, { t: 'Ctrl+X는 잘라내기다' }, { t: '복사를 하면 원본이 사라진다', correct: true }, { t: '붙여넣기는 Ctrl+V다' }], right: '정답! 복사는 원본을 그대로 둬요 — 사라지는 건 잘라내기죠. 그래서 그게 틀린 설명!', wrong: '다시 봐요. 사라지는 건 “잘라내기”예요. 복사는 원본을 그대로 둡니다.' },
  recap: '복사(Ctrl+C)=원본 유지·사본 / 잘라내기(Ctrl+X)=원본 이동 / 붙여넣기(Ctrl+V) · 클립보드엔 최근 1개만',
}

const CONCEPTS: Concept[] = [TRASH, SHORTCUT, FOLDER, CLIPBOARD]

/* ---------- helpers ---------- */
const html = (s: string) => <span dangerouslySetInnerHTML={{ __html: s }} />
function shuffle<T>(a: T[]): T[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }

/* ---------- screens ---------- */
function Home({ onPick }: { onPick: (c: Concept) => void }) {
  const total = CONCEPTS.length, done = CONCEPTS.filter((c) => c.done).length, pct = Math.round((done / total) * 100)
  return (
    <main className="flex-1 overflow-y-auto px-5 pb-10">
      <section className="mt-2 rounded-[26px] p-6 text-white shadow-[0_14px_34px_rgba(27,92,255,0.34)] bg-gradient-to-br from-[#2f6bff] to-[#143fb0]">
        <span className="inline-block text-[12.5px] font-bold bg-white/20 rounded-full px-3 py-1">개념 형성형 학습</span>
        <h1 className="mt-3.5 text-[27px] leading-[1.28] font-extrabold tracking-tight">
          <mark className="bg-white/25 text-white rounded-md px-1.5 box-decoration-clone">이해</mark>하고 나면,<br />
          <mark className="bg-white/25 text-white rounded-md px-1.5 box-decoration-clone">이름</mark>이 붙는다
        </h1>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/90">배경지식 없이 출발해 스스로 추론하고, 구조를 그린 뒤 용어를 붙여 시험까지 잇는 5단계 학습이에요.</p>
      </section>
      <section className="mt-5 grid grid-cols-5 gap-1.5">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-col items-center gap-1.5">
            <div className="w-8 h-8 rounded-full grid place-items-center text-[13px] font-extrabold text-white" style={{ background: BRAND }}>{i + 1}</div>
            <div className="text-[10.5px] font-semibold text-slate-500 text-center leading-tight">{s}</div>
          </div>
        ))}
      </section>
      <div className="mt-7 flex items-center justify-between">
        <div className="text-[13.5px] font-extrabold text-slate-400 tracking-wide">개념 선택 · 1-1 한글 Windows 기본</div>
        <div className="text-[13px] font-bold" style={{ color: BRAND }}>{done}/{total}</div>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: BRAND }} /></div>
      <section className="mt-4 flex flex-col gap-3">
        {CONCEPTS.map((c, i) => (
          <motion.button key={c.id} onClick={() => onPick(c)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, type: 'spring', stiffness: 300, damping: 26 }} whileTap={{ scale: 0.98 }} className="group flex items-center gap-4 p-4 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.05)] text-left hover:shadow-[0_8px_24px_rgba(15,23,42,0.09)]">
            <div className="w-[52px] h-[52px] shrink-0 rounded-2xl grid place-items-center" style={{ background: c.tint }}>{c.icon}</div>
            <div className="flex-1 min-w-0"><div className="font-extrabold text-[17px] text-slate-900 truncate">{c.title}</div><div className="text-[13px] text-slate-400 truncate">{c.sub}</div></div>
            {c.done ? <span className="shrink-0 w-6 h-6 rounded-full grid place-items-center text-white text-[13px]" style={{ background: '#16a34a' }}>✓</span>
              : <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-slate-300" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>}
          </motion.button>
        ))}
      </section>
    </main>
  )
}

function Levels({ levels, terms }: { levels: { label: string; sub: string }[]; terms?: (string | null)[] }) {
  const shades = ['#1B5CFF', '#4f7dff', '#86a6ff', '#bcccff']
  return (
    <div className="mt-4 flex flex-col gap-2.5">
      {levels.map((lv, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12, type: 'spring', stiffness: 280, damping: 22 }} className="flex items-center gap-3" style={{ width: `${64 + i * 12}%` }}>
          <div className="flex-1 rounded-2xl px-4 py-3 text-white flex items-center gap-3 shadow-sm" style={{ background: shades[i] }}>
            <span className="w-6 h-6 rounded-full bg-white/25 grid place-items-center text-[12px] font-extrabold">{i + 1}</span>
            <span className="font-extrabold text-[15px]">{terms && terms[i] ? terms[i] : lv.label}</span>
            <span className="ml-auto text-[11px] font-semibold text-white/85">{lv.sub}</span>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

function Flow({ c, onExit, onDone }: { c: Concept; onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [okSteps, setOk] = useState<boolean[]>([true, false, false, false, false])
  const setStepOk = (v: boolean) => setOk((p) => { const n = p.slice(); n[step] = v; return n })
  const stepColor = BRAND
  useEffect(() => { track('concept_open', { c: c.id, title: c.title }) }, [])
  useEffect(() => { track('step_view', { c: c.id, step, name: STEPS[step] }) }, [step])

  return (
    <>
      <header className="px-3 pt-4 pb-2">
        <div className="flex items-center">
          <button onClick={() => (step === 0 ? onExit() : setStep(step - 1))} className="w-10 h-10 grid place-items-center rounded-xl text-slate-700 active:bg-slate-100 text-2xl">‹</button>
          <div className="flex-1 text-center text-[14px] font-bold text-slate-500">{c.title}</div>
          <div className="w-10" />
        </div>
        <div className="flex gap-1.5 mt-2 px-2">
          {STEPS.map((_, i) => <div key={i} className="flex-1 h-1.5 rounded-full transition-all" style={{ background: i <= step ? stepColor : '#e6e9f0' }} />)}
        </div>
        <div className="flex items-center gap-2 px-2 mt-3">
          <span className="text-[11px] font-extrabold text-white px-2 py-0.5 rounded-md" style={{ background: stepColor }}>STEP {step + 1}</span>
          <b className="text-[19px] font-extrabold tracking-tight text-slate-900">{STEPS[step]}</b>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto overflow-x-hidden px-5 pb-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -22 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
            {step === 0 && <StepSituation c={c} onReady={() => setStepOk(true)} />}
            {step === 1 && <StepIntuition c={c} onReady={() => setStepOk(true)} />}
            {step === 2 && <StepStructure c={c} onReady={() => setStepOk(true)} />}
            {step === 3 && <StepMapping c={c} onReady={() => setStepOk(true)} />}
            {step === 4 && <StepExam c={c} onReady={() => setStepOk(true)} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="px-5 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] bg-gradient-to-t from-white via-white to-transparent">
        <button
          disabled={!okSteps[step]}
          onClick={() => (step < 4 ? setStep(step + 1) : onDone())}
          className="w-full py-4 rounded-2xl text-white text-[17px] font-extrabold transition active:translate-y-[3px] disabled:opacity-100"
          style={{ background: okSteps[step] ? stepColor : '#cdd5e3', boxShadow: okSteps[step] ? '0 4px 0 rgba(0,0,0,.16)' : 'none' }}
        >{step < 4 ? '다음' : '학습 완료'}</button>
      </footer>
    </>
  )
}

/* 일반 개념 상황 일러스트 (개념 아이콘 + 비유 라벨이 떠다니는 깔끔한 패널) */
function GenericScene({ c }: { c: Concept }) {
  const lv = c.structure?.levels ?? []
  return (
    <div className="rounded-3xl p-6 border border-slate-100 bg-gradient-to-br from-[#f3f7ff] to-[#e9eefb]">
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }} className="w-[72px] h-[72px] mx-auto rounded-3xl bg-white grid place-items-center shadow-md">
        <div className="scale-[1.6]">{c.icon}</div>
      </motion.div>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {lv.map((l, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12, type: 'spring', stiffness: 280, damping: 22 }} className="px-3.5 py-2 rounded-xl bg-white shadow-sm text-[13.5px] font-bold text-slate-700 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: BRAND }} />{l.label}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function StepSituation({ c, onReady }: { c: Concept; onReady: () => void }) {
  useEffect(() => { onReady(); speak(c.situation!.lead) }, [])
  return (
    <div>
      <GenericScene c={c} />
      <p className="mt-5 text-[17px] leading-[1.7] text-slate-700">{html(c.situation!.lead)}</p>
      <div className="mt-4 flex items-start gap-2.5 rounded-2xl p-4 bg-[#eef4ff] border border-[#dbe7ff] text-[#2a4a86] text-[14.5px] leading-relaxed"><IcoBulb /><span>{c.situation!.note}</span></div>
    </div>
  )
}

function StepIntuition({ c, onReady }: { c: Concept; onReady: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)
  const s = c.intuition!
  useEffect(() => { speak(s.q) }, [])
  const choose = (i: number) => {
    if (picked !== null) return
    if (s.options[i].correct) { setPicked(i); onReady(); speak(s.reward) }
    else { setWrong(i); setTimeout(() => setWrong(null), 500) }
  }
  return (
    <div>
      <p className="text-[18px] font-extrabold leading-snug text-slate-900">{s.q}</p>
      <p className="text-[13.5px] text-slate-400 mt-1">직관적으로 골라 보세요. 정답이 아니어도 괜찮아요.</p>
      <div className="mt-5 flex flex-col gap-3">
        {s.options.map((o, i) => {
          const right = picked === i, isWrong = wrong === i
          return (
            <motion.button key={i} onClick={() => choose(i)} whileTap={{ scale: 0.97 }} animate={right ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.32 }}
              className={`flex items-center gap-3 p-4 rounded-2xl border-2 text-[16.5px] font-semibold text-left transition-colors ${isWrong ? 'animate-[shake_.4s]' : ''}`}
              style={{ borderColor: right ? '#16a34a' : '#e2e8f3', background: right ? '#e9f9ef' : '#fff', color: right ? '#0f7a38' : '#2b333f', boxShadow: '0 2px 0 #e2e8f3' }}>
              <span className="w-6 h-6 rounded-full grid place-items-center text-[13px] font-extrabold" style={{ background: right ? '#16a34a' : '#eef1f6', color: right ? '#fff' : '#64748b' }}>{right ? '✓' : i + 1}</span>
              {o.t}
            </motion.button>
          )
        })}
      </div>
      {picked !== null && <div className="mt-4 flex items-start gap-2.5 rounded-2xl p-4 bg-[#e9f9ef] border border-[#c8efd6] text-[#0f7a38] text-[15px] font-semibold leading-relaxed"><IcoCheck /><span>{s.reward}</span></div>}
    </div>
  )
}

function StepStructure({ c, onReady }: { c: Concept; onReady: () => void }) {
  const s = c.structure!
  useEffect(() => { speak(s.lead + '. ' + s.cap); const t = setTimeout(onReady, 1500); return () => clearTimeout(t) }, [])
  return (
    <div>
      <p className="text-[17px] leading-[1.7] text-slate-700">{html(s.lead)}</p>
      <Levels levels={s.levels} />
      <p className="mt-4 text-center text-[12.5px] font-semibold text-slate-400">{s.cap}</p>
    </div>
  )
}

function StepMapping({ c, onReady }: { c: Concept; onReady: () => void }) {
  const s = c.mapping!
  const levels = c.structure!.levels
  const [placed, setPlaced] = useState<(string | null)[]>(levels.map(() => null))
  const [sel, setSel] = useState<string | null>(null)
  const [bad, setBad] = useState<number | null>(null)
  const chips = useMemo(() => shuffle(s.pairs.map((p) => p.term)), [])
  const usedTerms = placed.filter(Boolean) as string[]
  useEffect(() => { speak(s.lead) }, [])
  const place = (slot: number) => {
    if (!sel || placed[slot]) return
    const correctTerm = s.pairs[slot].term
    if (sel === correctTerm) {
      const n = placed.slice(); n[slot] = sel; setPlaced(n); setSel(null)
      try { const o = new (window.AudioContext || (window as any).webkitAudioContext)(); const g = o.createGain(); const osc = o.createOscillator(); osc.type = 'triangle'; osc.frequency.value = 660; g.gain.value = .12; osc.connect(g); g.connect(o.destination); osc.start(); osc.stop(o.currentTime + .12) } catch { /* */ }
      if (n.every(Boolean)) { onReady(); speak('이미 이해한 구조 위에 진짜 용어를 붙였어요.') }
    } else { setBad(slot); setTimeout(() => setBad(null), 450) }
  }
  return (
    <div>
      <p className="text-[16px] leading-[1.6] text-slate-700">{html(s.lead)}</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {levels.map((lv, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="w-[112px] shrink-0 rounded-xl px-3 py-2.5 text-[13.5px] font-bold text-white text-center" style={{ background: ['#1B5CFF', '#4f7dff', '#86a6ff', '#bcccff'][i] }}>{lv.label}</div>
            <span className="text-slate-300">→</span>
            <button onClick={() => place(i)} className={`flex-1 rounded-xl px-3 py-2.5 text-[14.5px] font-bold text-center border-2 transition ${bad === i ? 'animate-[shake_.4s]' : ''}`}
              style={{ borderStyle: placed[i] ? 'solid' : 'dashed', borderColor: placed[i] ? BRAND : '#cdd5e3', color: placed[i] ? '#1f4fd0' : '#94a3b8', background: placed[i] ? '#eef4ff' : '#fff' }}>
              {placed[i] ? <mark className="bg-[#ffe98a] rounded px-1">{placed[i]}</mark> : '여기에 놓기'}
            </button>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2.5 justify-center">
        {chips.map((t) => {
          const used = usedTerms.includes(t)
          if (used) return null
          const on = sel === t
          return <button key={t} onClick={() => setSel(on ? null : t)} className="rounded-xl px-4 py-3 text-[14.5px] font-extrabold border-2 transition active:translate-y-[2px]"
            style={{ borderColor: BRAND, color: '#1f4fd0', background: on ? '#dbe7ff' : '#fff', boxShadow: '0 3px 0 #c3d4ff', outline: on ? `3px solid #bcd0ff` : 'none' }}>{t}</button>
        })}
      </div>
      {placed.every(Boolean) && <div className="mt-5 flex items-start gap-2.5 rounded-2xl p-4 bg-[#eef4ff] border border-[#dbe7ff] text-[#23478f] text-[15px] font-semibold"><IcoCheck /><span>이미 이해한 구조 위에 진짜 용어를 붙였어요!</span></div>}
    </div>
  )
}

function StepExam({ c, onReady }: { c: Concept; onReady: () => void }) {
  const s = c.exam!
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)
  useEffect(() => { speak(s.q) }, [])
  const choose = (i: number) => {
    if (picked !== null && s.options[picked].correct) return
    if (s.options[i].correct) { setPicked(i); onReady(); speak(s.right) }
    else { setPicked(i); setWrong(i); setTimeout(() => setWrong(null), 500) }
  }
  const answered = picked !== null
  const isRight = answered && s.options[picked!].correct
  return (
    <div>
      <p className="text-[13.5px] text-slate-400">시험에서는 이렇게 나와요.</p>
      <p className="mt-1.5 text-[18px] font-extrabold leading-snug text-slate-900">Q. {s.q}</p>
      <div className="mt-5 flex flex-col gap-3">
        {s.options.map((o, i) => {
          const isSel = picked === i
          const good = isSel && o.correct, bad = isSel && !o.correct
          return (
            <motion.button key={i} onClick={() => choose(i)} whileTap={{ scale: 0.97 }} animate={good ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.32 }} className={`flex items-center gap-3 p-4 rounded-2xl border-2 text-[16.5px] font-semibold text-left transition-colors ${wrong === i ? 'animate-[shake_.4s]' : ''}`}
              style={{ borderColor: good ? '#0d9488' : bad ? '#ef4444' : '#e2e8f3', background: good ? '#e4f4f2' : bad ? '#fdecec' : '#fff', color: good ? '#0a6b62' : bad ? '#c0392b' : '#2b333f', boxShadow: '0 2px 0 #e2e8f3' }}>
              <span className="w-6 h-6 rounded-full grid place-items-center text-[13px] font-extrabold" style={{ background: good ? '#0d9488' : '#eef1f6', color: good ? '#fff' : '#64748b' }}>{good ? '✓' : i + 1}</span>
              {o.t}
            </motion.button>
          )
        })}
      </div>
      {isRight && <div className="mt-4 flex items-start gap-2.5 rounded-2xl p-4 bg-[#e4f4f2] border border-[#bfe7e1] text-[#0a6b62] text-[15px] font-semibold leading-relaxed"><IcoCheck /><span>{s.right}</span></div>}
      {answered && !isRight && <div className="mt-4 flex items-start gap-2.5 rounded-2xl p-4 bg-[#fdecec] border border-[#f7d4d4] text-[#c0392b] text-[15px] font-semibold leading-relaxed"><IcoChat /><span>{s.wrong}</span></div>}
    </div>
  )
}

function Done({ c, onHome }: { c: Concept; onHome: () => void }) {
  useEffect(() => {
    speak(c.title + ' 완료! 잘했어요.')
    const fire = () => confetti({ particleCount: 90, spread: 72, origin: { y: 0.6 }, colors: ['#1B5CFF', '#16a34a', '#f59e0b', '#ef4444', '#6366f1'] })
    fire(); const t = setTimeout(fire, 280); return () => clearTimeout(t)
  }, [])
  return (
    <main className="flex-1 grid place-items-center px-6 text-center">
      <div>
        <motion.div initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 13 }} className="mx-auto w-28 h-28">
          <svg viewBox="0 0 112 112" className="w-full h-full">
            <circle cx="56" cy="56" r="40" fill={BRAND} />
            <circle cx="56" cy="56" r="40" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
            <path d="M38 57 L51 70 L76 42" fill="none" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
            <g stroke="none">
              <path d="M20 30 l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8Z" fill="#f59e0b" />
              <path d="M90 24 l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6Z" fill="#16a34a" />
              <circle cx="94" cy="74" r="3.4" fill="#6366f1" />
              <circle cx="18" cy="78" r="3" fill="#ef4444" />
            </g>
          </svg>
        </motion.div>
        <h2 className="text-[23px] font-extrabold mt-2">{c.title} 완료!</h2>
        <p className="text-slate-400 mt-1">구조로 이해하고 용어까지 붙였어요.</p>
        <div className="mt-6 rounded-2xl p-4 bg-[#eef4ff] text-[#23478f] text-[14.5px] leading-relaxed text-left"><b>핵심 한 줄</b><br />{c.recap}</div>
        <button onClick={onHome} className="mt-6 w-full py-4 rounded-2xl text-white text-[17px] font-extrabold" style={{ background: BRAND, boxShadow: '0 4px 0 rgba(0,0,0,.16)' }}>처음으로</button>
      </div>
    </main>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on} className="w-[52px] h-[30px] rounded-full p-0.5 transition shrink-0" style={{ background: on ? BRAND : '#cbd5e1' }}>
      <span className="block w-[26px] h-[26px] rounded-full bg-white shadow transition" style={{ transform: on ? 'translateX(22px)' : 'none' }} />
    </button>
  )
}

function SettingsScreen({ s, set, onBack }: { s: Settings; set: (s: Settings) => void; onBack: () => void }) {
  const Row = ({ label, desc, children }: { label: string; desc?: string; children: ReactNode }) => (
    <div className="flex items-center gap-3 py-4 border-b border-slate-100">
      <div className="flex-1"><div className="text-[16px] font-bold text-slate-800">{label}</div>{desc && <div className="text-[13px] text-slate-400 mt-0.5">{desc}</div>}</div>{children}
    </div>
  )
  const sizes = [{ v: 1, l: '보통' }, { v: 1.15, l: '크게' }, { v: 1.3, l: '더 크게' }]
  return (
    <>
      <header className="px-3 pt-4 pb-2 flex items-center">
        <button onClick={onBack} className="w-10 h-10 grid place-items-center rounded-xl text-slate-700 active:bg-slate-100 text-2xl">‹</button>
        <div className="flex-1 text-center text-[15px] font-bold text-slate-600">설정</div><div className="w-10" />
      </header>
      <main className="flex-1 overflow-y-auto px-5 pb-10">
        <Row label="글자 크기" desc="읽기 편한 크기로">
          <div className="flex gap-1.5">{sizes.map((z) => (
            <button key={z.v} onClick={() => set({ ...s, fontScale: z.v })} className="px-3 py-2 rounded-xl text-[13px] font-bold border-2" style={{ borderColor: s.fontScale === z.v ? BRAND : '#e2e8f3', color: s.fontScale === z.v ? '#1f4fd0' : '#64748b', background: s.fontScale === z.v ? '#eef4ff' : '#fff' }}>{z.l}</button>
          ))}</div>
        </Row>
        <Row label="음성 안내" desc="단계마다 읽어주기"><Toggle on={s.sound} onChange={(v) => set({ ...s, sound: v })} /></Row>
        <Row label="고대비" desc="글자·테두리를 더 진하게"><Toggle on={s.contrast} onChange={(v) => set({ ...s, contrast: v })} /></Row>
        <Row label="모션 줄이기" desc="움직임을 최소화"><Toggle on={!s.motion} onChange={(v) => set({ ...s, motion: !v })} /></Row>
        <p className="mt-6 text-center text-[12px] text-slate-300">개인정보는 수집하지 않아요.</p>
      </main>
    </>
  )
}

function DevDash({ onBack }: { onBack: () => void }) {
  const ev = getEvents()
  const sess = new Set(ev.map((e) => e.s)).size
  const opens: Record<string, number> = {}; const completes = ev.filter((e) => e.e === 'concept_complete').length
  ev.forEach((e) => { if (e.e === 'concept_open') { const k = (e.title as string) || (e.c as string) || '?'; opens[k] = (opens[k] || 0) + 1 } })
  const stepViews = [0, 0, 0, 0, 0]; ev.forEach((e) => { if (e.e === 'step_view' && typeof e.step === 'number') stepViews[e.step]++ })
  const fmt = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초' }
  const exp = () => { const b = new Blob([JSON.stringify(ev, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'analytics.json'; a.click() }
  const maxOpen = Math.max(1, ...Object.values(opens)), maxSv = Math.max(1, ...stepViews)
  const bar = (n: number, max: number) => <div className="flex-1 h-2 rounded bg-slate-700"><div className="h-2 rounded bg-indigo-400" style={{ width: Math.max(4, Math.round((n / max) * 100)) + '%' }} /></div>
  return (
    <div className="flex-1 overflow-y-auto bg-[#0f1422] text-slate-200">
      <div className="sticky top-0 bg-[#0f1422] px-4 py-3 flex items-center gap-2 border-b border-slate-700">
        <b className="text-[15px]">📊 개발자 분석</b><span className="text-[11px] text-slate-500">사용자 비공개</span>
        <button onClick={onBack} className="ml-auto text-[13px] font-bold bg-slate-700 rounded-lg px-3 py-1.5">닫기</button>
      </div>
      <div className="p-4 space-y-5 text-[13px]">
        <div className="grid grid-cols-4 gap-2">
          {([['세션', String(sess)], ['사용시간', fmt(activeMsTotal())], ['완료', String(completes)], ['이벤트', String(ev.length)]] as [string, string][]).map(([l, v]) => (
            <div key={l} className="bg-[#161d2e] rounded-xl p-2.5"><div className="text-[16px] font-extrabold">{v}</div><div className="text-[10.5px] text-slate-500">{l}</div></div>
          ))}
        </div>
        <div><div className="text-slate-400 font-bold mb-2">가장 많이 본 개념</div>{Object.keys(opens).length ? Object.entries(opens).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div key={k} className="flex items-center gap-2 py-1"><span className="w-24 shrink-0 truncate">{k}</span>{bar(v, maxOpen)}<span className="w-5 text-right">{v}</span></div>) : <div className="text-slate-600">아직 없음</div>}</div>
        <div><div className="text-slate-400 font-bold mb-2">단계별 조회</div>{STEPS.map((st, i) => <div key={i} className="flex items-center gap-2 py-1"><span className="w-24 shrink-0">{i + 1}. {st}</span>{bar(stepViews[i], maxSv)}<span className="w-5 text-right">{stepViews[i]}</span></div>)}</div>
        <div className="flex gap-2"><button onClick={exp} className="flex-1 bg-indigo-500 rounded-lg py-2.5 font-bold">JSON 내보내기</button><button onClick={() => { if (confirm('이 기기 분석 데이터를 지울까요?')) { clearEvents(); onBack() } }} className="flex-1 bg-slate-700 rounded-lg py-2.5 font-bold">초기화</button></div>
        <p className="text-slate-500 leading-relaxed">이 기기 기록만 표시. 여러 사용자 집계는 코드의 <b className="text-slate-300">ANALYTICS_ENDPOINT</b>에 서버 URL을 넣으면 자동 전송돼요(익명).</p>
      </div>
    </div>
  )
}

const _tap = { n: 0, t: 0 }

export default function App() {
  const [view, setView] = useState<{ s: 'home' | 'flow' | 'soon' | 'done' | 'settings' | 'dev'; c?: Concept }>({ s: 'home' })
  const [s, setS] = useState<Settings>(() => loadSettings())
  useEffect(() => { applySettings(s) }, [s])
  const set = (n: Settings) => { setS(n); saveSettings(n); track('setting_change', { ...n }) }
  const titleTap = () => { const now = Date.now(); _tap.n = now - _tap.t < 700 ? _tap.n + 1 : 1; _tap.t = now; if (_tap.n >= 5) { _tap.n = 0; setView({ s: 'dev' }) } }
  return (
    <MotionConfig reducedMotion={s.motion ? 'user' : 'always'}>
    <div className="min-h-dvh bg-[#eef1f6] flex justify-center">
      <div id="appframe" className="w-full max-w-[440px] min-h-dvh bg-white flex flex-col shadow-[0_0_60px_rgba(15,23,42,0.08)]">
        {view.s === 'home' && (
          <>
            <header className="sticky top-0 z-10 bg-white/90 backdrop-blur px-5 pt-4 pb-3 flex items-center">
              <div className="w-9" />
              <div onClick={titleTap} className="flex-1 text-center text-[15px] font-bold text-slate-500 select-none">개념 형성 학습</div>
              <button onClick={() => setView({ s: 'settings' })} aria-label="설정" className="w-9 h-9 grid place-items-center rounded-xl text-slate-600 active:bg-slate-100">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></svg>
              </button>
            </header>
            <Home onPick={(c) => setView(c.ready ? { s: 'flow', c } : { s: 'soon', c })} />
          </>
        )}
        {view.s === 'flow' && view.c && <Flow c={view.c} onExit={() => setView({ s: 'home' })} onDone={() => { track('concept_complete', { c: view.c!.id }); setView({ s: 'done', c: view.c }) }} />}
        {view.s === 'done' && view.c && <Done c={view.c} onHome={() => setView({ s: 'home' })} />}
        {view.s === 'settings' && <SettingsScreen s={s} set={set} onBack={() => setView({ s: 'home' })} />}
        {view.s === 'dev' && <DevDash onBack={() => setView({ s: 'home' })} />}
        {view.s === 'soon' && view.c && (
          <main className="flex-1 grid place-items-center px-6 text-center">
            <div>
              <div className="w-16 h-16 mx-auto rounded-2xl grid place-items-center" style={{ background: view.c.tint }}>{view.c.icon}</div>
              <h2 className="text-[22px] font-extrabold mt-4">{view.c.title}</h2>
              <p className="text-slate-400 mt-1">이 개념은 준비 중이에요.</p>
              <button onClick={() => setView({ s: 'home' })} className="mt-6 px-6 py-3 rounded-2xl text-white font-extrabold" style={{ background: BRAND }}>← 개념 목록</button>
            </div>
          </main>
        )}
      </div>
    </div>
    </MotionConfig>
  )
}
