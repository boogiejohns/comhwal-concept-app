import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import confetti from 'canvas-confetti'
import { speak, track, loadSettings, saveSettings, applySettings, getEvents, clearEvents, activeMsTotal, fetchRemoteEvents, hasRemote, type Settings } from './lib/app'

const BRAND = '#1B5CFF'

/* ---------- icons ---------- */
const Stack = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 21 7.5 12 12 3 7.5 12 3Z" /><path d="M3 12l9 4.5L21 12" /><path d="M3 16.5 12 21l9-4.5" /></svg>
const Chip = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="7" width="10" height="10" rx="2" /><rect x="4.5" y="4.5" width="15" height="15" rx="3.5" /><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" /></svg>
const Note = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
const Calc = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" /></svg>
const Disk = () => <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke={BRAND} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3h11l3 3v15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M8 3v5h7V3M8 21v-6h8v6" /></svg>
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

const MEM: Concept = {
  id: 'mem', title: '기억장치 계층', sub: '창고·서랍·메모지로 이해', tint: '#eef2ff', icon: <Stack />, done: true, ready: true,
  situation: {
    lead: '자주 쓰는 물건은 <b>손 가까이</b>, 가끔 쓰는 건 <b>서랍</b>, 거의 안 쓰는 건 <b>창고</b>에 둬요. 가까울수록 <b>빨리</b> 꺼내지만 둘 자리는 <b>좁아요.</b>',
    note: '컴퓨터의 기억장치도 똑같이 움직여요. 이 그림을 머릿속에 담아두세요.',
  },
  intuition: {
    q: '가장 자주, 가장 빨리 꺼내 써야 하는 물건은 어디에 둘까요?',
    options: [{ t: '멀리 있는 창고' }, { t: '책상 서랍 안' }, { t: '바로 손에 쥔 메모지', correct: true }],
    reward: '맞아요! 빨리 쓰려면 가까이 둬야죠. 이 직관이 곧 개념의 뼈대가 됩니다.',
  },
  structure: {
    lead: '가까운 순서대로 쌓으면 이런 <b>피라미드</b>가 돼요.',
    levels: [
      { label: '손에 쥔 메모지', sub: '가장 빠름·가장 작음' },
      { label: '책상 위', sub: '빠름' },
      { label: '책상 서랍', sub: '느림' },
      { label: '창고', sub: '가장 느림·가장 큼' },
    ],
    cap: '위로 갈수록 빠르고·작고·비쌈 · 아래로 갈수록 느리고·크고·쌈',
  },
  mapping: {
    lead: '직관 라벨에 <b>진짜 용어</b>를 붙여 보세요. (용어를 탭하고, 칸을 탭)',
    pairs: [
      { i: '손에 쥔 메모지', term: '레지스터' },
      { i: '책상 위', term: '캐시 메모리' },
      { i: '책상 서랍', term: '주기억장치(RAM)' },
      { i: '창고', term: '보조기억장치' },
    ],
  },
  exam: {
    q: '접근 속도가 가장 빠른 기억장치는?',
    options: [{ t: '보조기억장치' }, { t: '주기억장치' }, { t: '캐시 메모리' }, { t: '레지스터', correct: true }],
    right: '정답! 레지스터는 ‘손에 쥔 메모지’ — CPU 안에 있어 가장 빠릅니다.',
    wrong: '아쉬워요. ‘손에 쥔 메모지 = 레지스터’가 가장 빨랐던 걸 떠올려 봐요.',
  },
  recap: 'RAM=휘발성(작업) · ROM=비휘발성. 가까울수록 빠름: 레지스터 > 캐시 > 주기억 > 보조기억',
}

const CPU: Concept = {
  id: 'cpu', title: 'CPU의 구성', sub: '주방 비유로 이해', tint: '#eaf2ff', icon: <Chip />, ready: true,
  situation: { lead: '주방에서 요리할 땐 역할이 나뉘어요. <b>“이거 해!” 지시하는 셰프</b>, <b>직접 칼질·볶음을 하는 조리사</b>, 재료를 잠깐 올려두는 <b>도마</b>처럼요.', note: '컴퓨터의 두뇌 CPU도 똑같이 세 역할로 나뉘어 일해요.' },
  intuition: { q: '요리에서 실제로 칼질하고 볶는, 즉 “직접 처리”하는 역할은 누구일까요?', options: [{ t: '지시만 하는 셰프' }, { t: '직접 조리하는 조리사', correct: true }, { t: '재료를 올려둔 도마' }], reward: '맞아요! 실제 처리(계산)를 맡는 역할이 따로 있죠. CPU에선 이게 연산장치예요.' },
  structure: { lead: 'CPU라는 <b>한 칩</b> 안에 세 가지 역할이 모여 있어요.', levels: [{ label: '셰프 (지시)', sub: '명령' }, { label: '조리사 (처리)', sub: '계산' }, { label: '도마 (임시)', sub: '잠깐 저장' }], cap: '한 칩 안에서 세 역할이 함께 일해요' },
  mapping: { lead: '역할에 <b>진짜 용어</b>를 붙여 보세요.', pairs: [{ i: '셰프 (지시)', term: '제어장치(CU)' }, { i: '조리사 (처리)', term: '연산장치(ALU)' }, { i: '도마 (임시)', term: '레지스터' }] },
  exam: { q: '다음 중 CPU(중앙처리장치)의 구성요소가 아닌 것은?', options: [{ t: '제어장치(CU)' }, { t: '연산장치(ALU)' }, { t: '레지스터' }, { t: 'SSD(보조기억장치)', correct: true }], right: '정답! SSD는 보조기억장치라 CPU 구성요소가 아니에요. CPU는 제어·연산·레지스터 셋!', wrong: '다시 봐요. CPU 안엔 ‘셰프·조리사·도마’ = 제어·연산·레지스터만 있어요. SSD는 바깥 창고죠.' },
  recap: 'CPU = 제어장치(지시) + 연산장치(계산) + 레지스터(임시저장). SSD·RAM은 CPU 구성요소가 아니에요!',
}
const REG: Concept = {
  id: 'reg', title: '레지스터의 종류', sub: '용도별 메모지', tint: '#eff6ff', icon: <Note />, ready: true,
  situation: { lead: '책상에 용도가 정해진 <b>메모지</b>들이 붙어 있어요. <b>다음 할 일</b>, <b>지금 하는 일</b>, 물건의 <b>위치(번지)</b>, 그 <b>내용</b>을 각각 다른 메모지에 적어둬요.', note: 'CPU 안의 레지스터도 이렇게 각자 정해진 것만 담는 작은 메모지예요.' },
  intuition: { q: '메모지마다 적는 내용이 정해져 있어요. ‘지금 하는 일’은 어느 메모에 적을까요?', options: [{ t: '다음 할 일 메모' }, { t: '지금 하는 일 메모', correct: true }, { t: '위치(번지) 메모' }], reward: '맞아요! 레지스터도 각자 정해진 것만 담아요. ‘지금 하는 명령’을 담는 건 곧 IR이에요.' },
  structure: { lead: 'CPU 안에는 용도별 레지스터(메모지)가 따로 있어요.', levels: [{ label: '다음 할 일', sub: '주소' }, { label: '지금 하는 일', sub: '명령' }, { label: '위치(번지)', sub: '주소' }, { label: '내용(데이터)', sub: '데이터' }], cap: '각 레지스터는 정해진 한 가지만 담아요' },
  mapping: { lead: '메모지에 <b>진짜 레지스터 이름</b>을 붙여 보세요.', pairs: [{ i: '다음 할 일', term: 'PC (다음 주소)' }, { i: '지금 하는 일', term: 'IR (현재 명령)' }, { i: '위치(번지)', term: 'MAR (주소)' }, { i: '내용(데이터)', term: 'MBR (데이터)' }] },
  exam: { q: '현재 실행 중인 명령어를 저장하는 레지스터는?', options: [{ t: 'PC (프로그램 카운터)' }, { t: 'IR (명령 레지스터)', correct: true }, { t: 'MAR (주소 레지스터)' }, { t: 'MBR (버퍼 레지스터)' }], right: '정답! IR(명령 레지스터)는 ‘지금 하는 일’ 메모 — 현재 명령어를 담아요.', wrong: '다시 봐요. ‘지금 하는 일=현재 명령’은 IR이에요. PC는 ‘다음에 할 일(주소)’.' },
  recap: 'PC=다음 명령 주소 · IR=현재 명령 · MAR=주소 · MBR=데이터',
}
const ALU: Concept = {
  id: 'alu', title: '연산장치(ALU)', sub: '계산 작업대', tint: '#ecfdf5', icon: <Calc />, ready: true,
  situation: { lead: '계산 작업대를 떠올려 봐요. <b>더하는 도구</b>, 빼기를 돕는 <b>보수기</b>, 결과를 적는 <b>칠판</b>, 넘침을 알리는 <b>표시등</b>이 있어요.', note: 'CPU의 연산장치(ALU)도 이렇게 계산을 나눠서 처리해요.' },
  intuition: { q: '계산 결과를 잠깐 적어두는 곳은 어디일까요?', options: [{ t: '더하는 도구' }, { t: '결과를 적는 칠판', correct: true }, { t: '상태 표시등' }], reward: '맞아요! 결과를 잠깐 적는 칠판이 바로 누산기(AC)예요.' },
  structure: { lead: '연산장치(ALU) 안에는 계산을 나눠 맡는 부품들이 있어요.', levels: [{ label: '더하기 도구', sub: '덧셈' }, { label: '빼기 도우미', sub: '보수' }, { label: '결과 칠판', sub: '결과 저장' }, { label: '상태 표시등', sub: '상태' }], cap: 'ALU가 산술·논리 계산을 직접 처리해요' },
  mapping: { lead: '도구에 <b>진짜 이름</b>을 붙여 보세요.', pairs: [{ i: '더하기 도구', term: '가산기' }, { i: '빼기 도우미', term: '보수기' }, { i: '결과 칠판', term: '누산기(AC)' }, { i: '상태 표시등', term: '상태 레지스터' }] },
  exam: { q: '연산 결과를 일시적으로 저장하는 레지스터는?', options: [{ t: '가산기' }, { t: '보수기' }, { t: '누산기(AC)', correct: true }, { t: '상태 레지스터' }], right: '정답! 누산기(AC)가 ‘결과 칠판’ — 연산 결과를 잠깐 저장해요.', wrong: '다시 봐요. 결과를 담는 ‘칠판’은 누산기(AC)예요. 가산기는 덧셈 담당.' },
  recap: 'ALU = 가산기(덧셈)·보수기(뺄셈)·누산기(AC)(결과 저장)·상태 레지스터',
}
const RAM: Concept = {
  id: 'ram', title: '주기억장치 RAM·ROM', sub: '화이트보드 vs 설명서', tint: '#eef2ff', icon: <Disk />, ready: true,
  situation: { lead: '<b>화이트보드</b>는 자유롭게 썼다 지웠다 하지만, <b>전원을 끄면 싹 사라져요.</b> 반대로 <b>인쇄된 설명서</b>는 공장에서 박아둬서 <b>꺼도 그대로</b> 남아 있어요.', note: '주기억장치도 이렇게 두 종류예요 — 사라지는 것(RAM)과 남는 것(ROM).' },
  intuition: { q: '전원을 끄면 안에 든 내용이 모두 사라지는 것은 어느 쪽일까요?', options: [{ t: '인쇄된 설명서 (고정)' }, { t: '자유롭게 쓰는 화이트보드', correct: true }], reward: '맞아요! 자유롭게 쓰는 화이트보드는 끄면 사라져요 = 휘발성. 이게 바로 RAM이에요.' },
  structure: { lead: '주기억장치는 <b>RAM</b>과 <b>ROM</b>, 두 종류로 나뉘어요.', levels: [{ label: '화이트보드', sub: '끄면 사라짐' }, { label: '인쇄 설명서', sub: '꺼도 남음' }], cap: '끄면 사라짐 = 휘발성 · 꺼도 남음 = 비휘발성' },
  mapping: { lead: '각각에 <b>진짜 용어</b>를 붙여 보세요.', pairs: [{ i: '화이트보드', term: 'RAM (휘발성)' }, { i: '인쇄 설명서', term: 'ROM (비휘발성)' }] },
  exam: { q: '전원이 꺼지면 저장된 내용이 모두 사라지는(휘발성) 메모리는?', options: [{ t: 'ROM' }, { t: '하드디스크' }, { t: 'RAM', correct: true }, { t: 'SSD' }], right: '정답! RAM은 휘발성이라 전원을 끄면 사라져요(화이트보드처럼). ROM·HDD·SSD는 꺼도 남아요.', wrong: '다시 봐요. ‘화이트보드 = RAM = 휘발성’이 끄면 사라졌죠. 나머지는 꺼도 남는 것들이에요.' },
  recap: 'RAM=휘발성·읽고쓰기 자유(작업 공간, DRAM·SRAM) / ROM=비휘발성·읽기 전용(BIOS 저장)',
}

const CONCEPTS: Concept[] = [MEM, CPU, REG, ALU, RAM]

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
        <div className="text-[13.5px] font-extrabold text-slate-400 tracking-wide">개념 선택 · 1-4 하드웨어</div>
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

function Levels({ levels, terms, annotate }: { levels: { label: string; sub: string }[]; terms?: (string | null)[]; annotate?: (string | null | undefined)[] }) {
  const shades = ['#1B5CFF', '#4f7dff', '#86a6ff', '#bcccff']
  return (
    <div className="mt-4 flex flex-col gap-2.5">
      {levels.map((lv, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12, type: 'spring', stiffness: 280, damping: 22 }} className="flex items-center gap-3" style={{ width: `${64 + i * 12}%` }}>
          <div className="flex-1 rounded-2xl px-4 py-3 text-white flex items-center gap-3 shadow-sm" style={{ background: shades[i] }}>
            <span className="w-6 h-6 rounded-full bg-white/25 grid place-items-center text-[12px] font-extrabold shrink-0">{i + 1}</span>
            <div className="min-w-0">
              <div className="font-extrabold text-[15px] leading-tight">{terms && terms[i] ? terms[i] : lv.label}</div>
              {annotate && annotate[i] && <div className="text-[11.5px] font-semibold text-white/90 leading-tight mt-0.5">→ {annotate[i]}</div>}
            </div>
            <span className="ml-auto text-[11px] font-semibold text-white/85 shrink-0">{lv.sub}</span>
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

/* 기억장치 계층 — 움직이는 플랫 일러스트 (창고→서랍→메모지, 가까울수록 빠름) */
function MemScene() {
  const float = (dur: number, delay: number) => ({ animate: { y: [0, -5, 0] }, transition: { duration: dur, repeat: Infinity, ease: 'easeInOut' as const, delay } })
  return (
    <div className="rounded-3xl overflow-hidden border border-slate-100 bg-gradient-to-br from-[#f3f7ff] to-[#e9eefb]">
      <svg viewBox="0 0 360 196" className="w-full block">
        <defs>
          <linearGradient id="wh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#aab6c9" /><stop offset="1" stopColor="#8696ac" /></linearGradient>
          <linearGradient id="dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8d2a6" /><stop offset="1" stopColor="#cdac77" /></linearGradient>
          <linearGradient id="memo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe781" /><stop offset="1" stopColor="#ffd23e" /></linearGradient>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd98a" stopOpacity=".9" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
          <filter id="sh" x="-30%" y="-30%" width="160%" height="175%"><feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#1b2330" floodOpacity=".16" /></filter>
        </defs>
        <text x="40" y="22" fontSize="11" fontWeight="700" fill="#94a3b8">멀다 · 느림</text>
        <text x="320" y="22" textAnchor="end" fontSize="11" fontWeight="700" fill="#15a05f">가깝다 · 빠름</text>
        <line x1="44" y1="150" x2="316" y2="150" stroke="#cdd6e6" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <motion.ellipse cx="285" cy="100" rx="54" ry="48" fill="url(#glow)" animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} />
        {/* 창고 */}
        <motion.g {...float(3.4, 0)}>
          <ellipse cx="82" cy="148" rx="33" ry="5" fill="#1b2330" opacity=".08" />
          <polygon points="52,98 112,98 104,82 60,82" fill="#6f7d92" />
          <g filter="url(#sh)"><rect x="55" y="98" width="54" height="48" rx="4" fill="url(#wh)" /></g>
          <rect x="71" y="118" width="22" height="28" rx="2" fill="#5d6b80" />
          <rect x="71" y="125" width="22" height="2" fill="#7d8ba0" /><rect x="71" y="133" width="22" height="2" fill="#7d8ba0" />
          <text x="82" y="170" textAnchor="middle" fontSize="12" fontWeight="800" fill="#64748b">창고</text>
        </motion.g>
        {/* 서랍 */}
        <motion.g {...float(3, 0.4)}>
          <ellipse cx="177" cy="148" rx="33" ry="5" fill="#1b2330" opacity=".09" />
          <g filter="url(#sh)"><rect x="148" y="92" width="60" height="54" rx="5" fill="url(#dr)" /></g>
          <rect x="148" y="92" width="60" height="6" rx="3" fill="#efd9b0" />
          <rect x="156" y="104" width="44" height="11" rx="2.5" fill="#c9a86f" /><rect x="172" y="108" width="12" height="3" rx="1.5" fill="#8a6f3e" />
          <rect x="156" y="120" width="44" height="11" rx="2.5" fill="#c9a86f" /><rect x="172" y="124" width="12" height="3" rx="1.5" fill="#8a6f3e" />
          <text x="177" y="170" textAnchor="middle" fontSize="12" fontWeight="800" fill="#8a6f3e">서랍</text>
        </motion.g>
        {/* 메모지 */}
        <motion.g {...float(2.6, 0.2)}>
          <ellipse cx="284" cy="148" rx="36" ry="6" fill="#1b2330" opacity=".10" />
          <g filter="url(#sh)" transform="rotate(-5 284 104)">
            <rect x="252" y="74" width="66" height="62" rx="5" fill="url(#memo)" />
            <rect x="262" y="90" width="46" height="4" rx="2" fill="#d4ab32" /><rect x="262" y="100" width="46" height="4" rx="2" fill="#d4ab32" /><rect x="262" y="110" width="32" height="4" rx="2" fill="#d4ab32" />
          </g>
          <g transform="rotate(-28 300 120)"><rect x="272" y="116" width="6" height="7" rx="2" fill="#ec6b6b" /><rect x="276" y="116" width="44" height="7" rx="2" fill="#f4a93a" /><polygon points="320,116 332,119.5 320,123" fill="#e8d3a0" /></g>
          <text x="284" y="170" textAnchor="middle" fontSize="12" fontWeight="800" fill="#a07b1f">메모지</text>
        </motion.g>
        {/* 데이터 접근 스파크: 창고→서랍→메모지 */}
        <motion.circle r="5" fill="#1B5CFF" animate={{ cx: [82, 177, 284, 284], cy: [118, 112, 100, 100], opacity: [0, 1, 1, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', times: [0, 0.45, 0.85, 1] }} />
      </svg>
    </div>
  )
}

function StepSituation({ c, onReady }: { c: Concept; onReady: () => void }) {
  useEffect(() => { onReady(); speak(c.situation!.lead) }, [])
  return (
    <div>
      {c.id === 'mem' ? <MemScene /> : <GenericScene c={c} />}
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
  const annotate = s.levels.map((lv) => c.mapping?.pairs.find((p) => p.i === lv.label)?.term)
  useEffect(() => { speak(s.lead + '. ' + s.cap); const t = setTimeout(onReady, 1500); return () => clearTimeout(t) }, [])
  return (
    <div>
      <p className="text-[17px] leading-[1.7] text-slate-700">{html(s.lead)}</p>
      <Levels levels={s.levels} annotate={annotate} />
      <p className="mt-2.5 text-center text-[12px] font-semibold text-slate-400">화살표(→) 옆이 실제 시험 용어예요</p>
      <p className="mt-3 text-center text-[12.5px] font-semibold text-slate-400">{s.cap}</p>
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
  const [remote, setRemote] = useState<ReturnType<typeof getEvents> | null>(null)
  const [busy, setBusy] = useState(false)
  const isRemote = remote !== null
  const ev = remote ?? getEvents()
  const sess = new Set(ev.map((e) => e.s)).size
  const users = new Set(ev.map((e) => (e as Record<string, unknown>).u as string).filter(Boolean)).size
  const opens: Record<string, number> = {}; const completes = ev.filter((e) => e.e === 'concept_complete').length
  ev.forEach((e) => { if (e.e === 'concept_open') { const k = (e.title as string) || (e.c as string) || '?'; opens[k] = (opens[k] || 0) + 1 } })
  const stepViews = [0, 0, 0, 0, 0]; ev.forEach((e) => { if (e.e === 'step_view' && typeof e.step === 'number') stepViews[e.step]++ })
  const totalMs = isRemote ? ev.reduce((t, e) => t + (e.e === 'session_end' ? ((e.ms as number) || 0) : 0), 0) : activeMsTotal()
  const fmt = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초' }
  const exp = () => { const b = new Blob([JSON.stringify(ev, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'analytics.json'; a.click() }
  const loadRemote = async () => { setBusy(true); try { setRemote(await fetchRemoteEvents()) } catch (err) { alert('불러오기 실패: ' + (err as Error).message) } finally { setBusy(false) } }
  const maxOpen = Math.max(1, ...Object.values(opens)), maxSv = Math.max(1, ...stepViews)
  const bar = (n: number, max: number) => <div className="flex-1 h-2 rounded bg-slate-700"><div className="h-2 rounded bg-indigo-400" style={{ width: Math.max(4, Math.round((n / max) * 100)) + '%' }} /></div>
  return (
    <div className="flex-1 overflow-y-auto bg-[#0f1422] text-slate-200">
      <div className="sticky top-0 bg-[#0f1422] px-4 py-3 flex items-center gap-2 border-b border-slate-700">
        <b className="text-[15px]">개발자 분석</b>
        <span className={`text-[10.5px] font-bold rounded-full px-2 py-0.5 ${isRemote ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'}`}>{isRemote ? '전체 사용자' : '이 기기'}</span>
        <button onClick={onBack} className="ml-auto text-[13px] font-bold bg-slate-700 rounded-lg px-3 py-1.5">닫기</button>
      </div>
      <div className="p-4 space-y-5 text-[13px]">
        <div className="grid grid-cols-2 gap-2">
          <button onClick={loadRemote} disabled={busy} className="bg-emerald-600 disabled:opacity-50 rounded-lg py-2.5 font-bold">{busy ? '불러오는 중…' : '전체 사용자 불러오기'}</button>
          <button onClick={() => setRemote(null)} className="bg-slate-700 rounded-lg py-2.5 font-bold">이 기기만 보기</button>
        </div>
        {!hasRemote() && <p className="text-amber-400/90 text-[12px] leading-relaxed">※ 아직 수집 서버(ANALYTICS_ENDPOINT)가 설정되지 않아 ‘전체 사용자’는 비어 있어요. 구글 시트 연동 주소를 넣으면 다른 기기 사용 기록까지 모여요.</p>}
        <div className="grid grid-cols-4 gap-2">
          {([['사용자', isRemote ? String(users) : '—'], ['세션', String(sess)], ['사용시간', fmt(totalMs)], ['완료', String(completes)]] as [string, string][]).map(([l, v]) => (
            <div key={l} className="bg-[#161d2e] rounded-xl p-2.5"><div className="text-[16px] font-extrabold">{v}</div><div className="text-[10.5px] text-slate-500">{l}</div></div>
          ))}
        </div>
        <div><div className="text-slate-400 font-bold mb-2">가장 많이 본 개념</div>{Object.keys(opens).length ? Object.entries(opens).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div key={k} className="flex items-center gap-2 py-1"><span className="w-24 shrink-0 truncate">{k}</span>{bar(v, maxOpen)}<span className="w-5 text-right">{v}</span></div>) : <div className="text-slate-600">아직 없음</div>}</div>
        <div><div className="text-slate-400 font-bold mb-2">단계별 조회</div>{STEPS.map((st, i) => <div key={i} className="flex items-center gap-2 py-1"><span className="w-24 shrink-0">{i + 1}. {st}</span>{bar(stepViews[i], maxSv)}<span className="w-5 text-right">{stepViews[i]}</span></div>)}</div>
        <div className="flex gap-2"><button onClick={exp} className="flex-1 bg-indigo-500 rounded-lg py-2.5 font-bold">JSON 내보내기</button><button onClick={() => { if (confirm('이 기기 분석 데이터를 지울까요?')) { clearEvents(); onBack() } }} className="flex-1 bg-slate-700 rounded-lg py-2.5 font-bold">이 기기 초기화</button></div>
        <p className="text-slate-500 leading-relaxed">전체 사용자 집계는 코드의 <b className="text-slate-300">ANALYTICS_ENDPOINT</b>에 구글 시트(Apps Script) 주소를 넣으면 자동으로 모여요(익명).</p>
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
