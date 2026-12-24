import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react"
import { BloodLockup, OutArrow, SheetFooter, SheetInk } from "./sheet"
import {Ui} from "./Ui"
import {Derives} from "./Derives"
import {Refinements} from "./Refinements"
import {Concurrency} from "./Concurrency"
import {Shrinking} from "./Shrinking"
import { BloodMetricVal, BloodStamp, BloodText, BloodTabSpot, CopyHint, ROW_SPRING, suggestTravel, useBloodPool, useCopy } from "./bloodUi"
import { InkFieldBg } from "./InkFieldBg"
import { ChartDeck, useSectionKeys } from "./BenchCharts"
import {Verification} from "./Airlock"
import {Finale} from "./Finale"
import {clicks} from "./Click"
import {jumps} from "./Jump"
import {Effects} from "./Effects"
import {Bounds} from "./Safety"
import {Borrowing} from "./Borrowing"
import {Pages} from "./Travel"
import { Incremental } from "./Incremental"
import results from "./results.json"
import "./sims.css"
import "./landing.css"
import "./home-preview.css"
import "./Kawaii.css"

const repo = "https://github.com/normalityco/oil"
const starts = {
  agent: `Set up Oil from ${repo} and read its README.`,
  terminal: `git clone ${repo} && cd oil
blood load --stage-only . && blood build --dev blood.drive.main -o ./oil
./oil new hello && cd hello && ../oil test && ../oil run`,
}
// The number is centered, so a longer one moves its right edge. The edge rides the digits' spring.
function Speed({times}: {times:number}) {
  const d = times>=10 ? 0 : 2, edge = times.toFixed(d).length/2
  const pool = useBloodPool(), ref = useRef<HTMLSpanElement>(null), track = useRef(-1), goal = useRef(edge)
  const paint = () => {
    const off = pool && track.current>=0 ? pool.x(track.current)-goal.current : 0
    if (ref.current) ref.current.style.transform = Math.abs(off)<.003 ? "" : `translate3d(${off.toFixed(3)}ch,0,0)`
  }
  useLayoutEffect(()=>{
    if (!pool) return
    const id = track.current = pool.alloc(goal.current,.002), off = pool.onFrame(paint)
    return () => { off(); pool.free(id); track.current = -1 }
  },[pool])
  useLayoutEffect(()=>{
    goal.current = edge
    if (pool && track.current>=0) pool.set(track.current,edge,ROW_SPRING)
    paint()
  },[pool,edge])
  return <span ref={ref} className="speed-value"><BloodMetricVal value={{n:times,d,suffix:"×"}}/></span>
}
type Start = keyof typeof starts
const ways = Object.keys(starts) as Start[]
// Long addresses may only wrap after a slash.
function Breaks({text}: {text:string}) {
  return text.split(/\b\/\b/).map((s,i)=>i ? <Fragment key={i}>/<wbr/>{s}</Fragment> : s)
}
function Command({way}: {way:Start}) {
  const [copied, copy] = useCopy(starts[way])
  return <button type="button" className="bs-command start-command" onClick={copy}
    aria-label={way==="agent"?"Copy the setup prompt for a coding agent":"Copy the terminal commands"}>
    <span className="start-lines">{starts[way].split("\n").map(line=>
      <span key={line} className="start-line">{line.split(/(https:\S+)/).map((s,i)=>i%2?<span key={i} className="start-url"><Breaks text={s}/></span>:s)}</span>)}</span>
    <CopyHint copied={copied}/>
  </button>
}
function Install() {
  const [way, choose] = useState<Start>("agent")
  return <div className="bs-install-inline">
    <div className="bs-install-bar">
      <div className="bs-tabs" role="tablist" aria-label="Start with an agent or a terminal">
        {ways.map((key,i) =>
          <button key={key} role="tab" tabIndex={way===key?0:-1} aria-selected={way===key} data-current={way===key?"":undefined}
            onClick={()=>{suggestTravel(ways.indexOf(way), i); choose(key)}}>{key}</button>)}
        <BloodTabSpot/>
      </div>
    </div>
    <Pages index={ways.indexOf(way)} className="ink-pages start-pages">
      {ways.map(key=><div key={key}>
        <Command way={key}/>
        <a className="start-github" href={repo}>GitHub <OutArrow/></a>
      </div>)}
    </Pages>
  </div>
}

function Header(){
  return <header id="top" className="bs-hero">
    <InkFieldBg/>
    <BloodLockup/>
    <h1 className="bs-sr-only">Oil: a stupidly slow language for building anything</h1>
    <div className="bs-hero-sub">
      <p className="bs-hero-lead">
        a <BloodStamp href="#bench">stupidly slow</BloodStamp> language for building anything.<br/><BloodStamp href="#borrowing">memory-safe</BloodStamp> with <BloodStamp href="#effects">typed effects</BloodStamp> and <BloodStamp href="#verify">built-in verification</BloodStamp>.<br/>no garbage collector. includes a <BloodStamp href="#ui">native UI</BloodStamp> library.
      </p>
      <p className="hero-warning">
        <strong>early pre-alpha.</strong> cryptography and TLS are unaudited. do not use them in production.
      </p>
      <Install/>
    </div>
  </header>
}

type Suite = "w5" | "w10_30" | "w90" | "size"
type Row = (typeof results)[Suite]["rows"][number]
type Value = {n:number, d:number, suffix:string}
const isRow = (r: Row) => !r.tie && r.blood > r.rival
const time = (ms: number): Value => ms<10 ? {n:ms,d:2,suffix:" ms"} : ms<1000 ? {n:ms,d:1,suffix:" ms"} : {n:ms/1000,d:2,suffix:" s"}
const bytes = (n: number): Value => n<1e6 ? {n:n/1000,d:0,suffix:" kB"} : {n:n/1e6,d:1,suffix:" MB"}
const suites: {id:Suite, tab:string, rival:string, rows:string, headline:number, text:string}[] = [
  {id:"w5", tab:"5W", rival:"Blood -O3", rows:"workload", headline:0,
    text:"slower than Blood 0.0.22 -O3 across the reference suite at SAE 5W."},
  {id:"w10_30", tab:"10W-30", rival:"Blood -O3", rows:"workload", headline:0,
    text:"slower than Blood 0.0.22 -O3 across the reference suite at SAE 10W-30."},
  {id:"w90", tab:"90W", rival:"Blood -O3", rows:"workload", headline:0,
    text:"slower than Blood 0.0.22 -O3 across the reference suite at SAE 90W."},
  {id:"size", tab:"size", rival:"Blood -O3", rows:"binary", headline:0,
    text:"larger than Blood 0.0.22 -O3 with -O0, noinline optnone and debug line tables."},
]
const suiteTabs = suites.map(({id,tab}) => [id,tab] as const)
const maxRows = Math.max(1, ...suites.map(s => results[s.id].rows.filter(isRow).length))
const word = (n: number, size: boolean) => ({n, d:n>=10?0:2, suffix:size?"× larger":"× slower"})

function Benchmarks(){
  const [tab, choose] = useState<Suite>("w10_30")
  const step = (d:1|-1) => choose(old=>suites[(suites.findIndex(({id})=>id===old)+d+suites.length)%suites.length]!.id)
  const suite = suites.find(({id})=>id===tab)!
  const size = tab === "size", show = size ? bytes : time
  const resultsHref = `${repo}/blob/HEAD/bench/oil/main.blood`
  const rows = results[tab].rows.filter(isRow)
  const lead = (s: typeof suite) => {
    const r = results[s.id].rows[s.headline]
    if (!r || !isRow(r)) throw new Error(`Headline invalid: ${s.id}`)
    return r.blood/r.rival
  }
  const bars = rows.map(({label,blood,rival})=>({
    label, frac:Math.min(0.99, Math.max(0.55, 1 - rival/blood)), gain:word(blood/rival,size), bloodVal:show(blood), rivalVal:show(rival),
  }))
  return <section id="bench" className="bs-band bs-band-first" aria-label="Benchmarks">
    <div className="bs-rail">
      <h2>really slow</h2>
      <div className="bench-headlines">
        <p><BloodStamp className="speed-stamp"><Speed times={lead(suite)}/></BloodStamp> {suite.text}</p>
        {suites.map(s=><p key={s.id} aria-hidden="true"><BloodStamp className="speed-stamp">{lead(s).toFixed(lead(s)>=10?0:2)}×</BloodStamp> {s.text}</p>)}
      </div>
      <a className="bs-rail-link" href={resultsHref}>benchmark source <OutArrow /></a>
    </div>
    <div className="bs-body tool-charts">
      <ChartDeck bloodName="Oil" maxRows={maxRows} tabs={suiteTabs} tab={tab}
        active={{rows:bars,workloadCol:suite.rows,gainCol:"",bloodCol:"Oil",rivalCol:suite.rival,rivalTitle:"",
          footLeft:"",detailLabel:"benchmark source",detailHref:resultsHref}}
        onSelect={choose} onStep={step} ariaLabel="Benchmarks"/>
    </div>
  </section>
}

export function Home(){
  useSectionKeys()
  useEffect(clicks,[])
  useEffect(jumps,[])
  // The browser can resolve the fragment before React mounts the diagram.
  useEffect(()=>{
    const hash=location.hash
    const target=document.getElementById(hash.slice(1))
    if(!target||!target.matches("section")||window.scrollY)return
    let active=true
    document.fonts.ready.then(()=>{
      if(active&&location.hash===hash&&!window.scrollY)target.scrollIntoView()
    })
    return ()=>{active=false}
  },[])
  return <div className="blood-root"><SheetInk/>
    <div className="blood-sheet bs-has-ink bs-full bs-home rd-page">
      <main className="bs-wide-main">
        <Header/>
        <Benchmarks/>
        <Derives/>
        <Verification/>
        <Ui/>
        <Shrinking/>
        <Effects/>
        <Incremental/>
        <Refinements/>
        <Finale/>
        <Borrowing/>
        <Concurrency/>
        <Bounds/>
      </main>
      <SheetFooter home/>
    </div>
  </div>
}
