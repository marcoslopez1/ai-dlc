// PROTOTYPE, throwaway. Three study layouts (#a, #b, #c) and a paste test (#editor). State is in memory only.
import { ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { initialModules, type Module } from "./data"
import "./index.css"
import { PasteEditor } from "./PasteEditor"
import { VariantA } from "./VariantA"
import { VariantB } from "./VariantB"
import { VariantC } from "./VariantC"

const views = [["a", "A: Sidebar"], ["b", "B: Side by side"], ["c", "C: Timeline"], ["editor", "Paste test"]] as const
type State = { modules: Module[]; currentId: number }
const hot = (window as any).claude?.hot
const fromHash = () => Math.max(0, views.findIndex(([k]) => `#${k}` === location.hash))

function App({ saved }: { saved?: Partial<State> }) {
  const [view, setView] = useState(fromHash)
  const [modules, setModules] = useState(saved?.modules ?? initialModules)
  const [currentId, setCurrentId] = useState(saved?.currentId ?? (modules.find((m) => !m.done) ?? modules[0]).id)
  const latest = useRef<State>(null!)
  latest.current = { modules, currentId }
  useEffect(() => { hot?.snapshot?.(() => latest.current) }, [])
  const show = (i: number) => { const n = (i + views.length) % views.length; setView(n); location.hash = views[n][0]; window.scrollTo(0, 0) }
  useEffect(() => {
    const onHash = () => setView(fromHash())
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable], [role=tablist]")) return
      if (e.key === "ArrowLeft") show(view - 1)
      if (e.key === "ArrowRight") show(view + 1)
    }
    addEventListener("hashchange", onHash); addEventListener("keydown", onKey)
    return () => { removeEventListener("hashchange", onHash); removeEventListener("keydown", onKey) }
  }, [view])
  const update = (id: number, patch: Partial<Module>) => setModules((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  const props = { modules, current: modules.find((m) => m.id === currentId)!, update, open: (id: number) => { setCurrentId(id); if (view < 2) window.scrollTo(0, 0) } }
  const toggleTheme = () => {
    const r = document.documentElement
    const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
    r.dataset.theme = dark ? "light" : "dark"
  }
  const key = views[view][0]
  const pill = "flex size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
  return <>
    {key === "a" && <VariantA {...props} />}
    {key === "b" && <VariantB {...props} />}
    {key === "c" && <VariantC {...props} />}
    {key === "editor" && <PasteEditor onUse={(html) => { update(1, { html }); setCurrentId(1); show(0) }} />}
    <div role="group" aria-label="Prototype switcher" className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center rounded-full bg-blue-700 px-1 text-sm font-medium text-white shadow-lg">
      <button className={pill} aria-label="Previous view" onClick={() => show(view - 1)}><ChevronLeft className="size-5" /></button>
      <span className="w-36 text-center" aria-live="polite">{views[view][1]}</span>
      <button className={pill} aria-label="Next view" onClick={() => show(view + 1)}><ChevronRight className="size-5" /></button>
      <button className={pill} aria-label="Switch light or dark" onClick={toggleTheme}><Sun className="hidden size-4 dark:block" /><Moon className="size-4 dark:hidden" /></button>
    </div>
  </>
}
const start = (saved?: Partial<State>) => createRoot(document.getElementById("root")!).render(<App saved={saved} />)
hot?.ready ? hot.ready(start) : start(hot?.data)
