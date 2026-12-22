// PROTOTYPE. Sample Content is our own wording, not the course's text.
export type Module = { id: number; title: string; html: string; notes: string; done: boolean }

export const initialModules: Module[] = [
  { id: 1, title: "Pick your path", done: true, notes: "Installed at project scope so cloud sessions get the skills too.",
    html: `<p>Install the skills, then run the setup once per repo.</p><h2>Install</h2><pre><code>claude plugin marketplace add mattpocock/skills
claude plugin install mattpocock-skills@mattpocock</code></pre><h2>Set up the repo</h2><p>Run <code>/setup-matt-pocock-skills</code> and answer three questions:</p><ul><li>Where issues are tracked</li><li>Which triage labels to use</li><li>Where docs are saved</li></ul>` },
  { id: 2, title: "Grill with docs", done: true, notes: "Three rounds, 23 questions. Accepting the recommendations was quick, but I should push back more next time.",
    html: `<p>Let the agent question you until you both understand the plan, before any code is written.</p><h2>What it leaves behind</h2><ul><li>A glossary of agreed terms</li><li>Decision records for choices that are hard to reverse</li></ul>` },
  { id: 3, title: "Prototype and handoff", done: false, notes: "",
    html: `<p>Test the uncertain part in a toy version before you commit to it.</p><h2>Two kinds of prototype</h2><ol><li><strong>Look:</strong> several different layouts, side by side</li><li><strong>Logic:</strong> a small demo of how something behaves</li></ol><h2>Run it</h2><pre><code>/mattpocock-skills:prototype Show me 3 layouts for the study screen</code></pre><h2>Afterwards</h2><p>Keep the answer and discard the code. Use <code>/handoff</code> to carry what you learned into a fresh session.</p><blockquote><p>A prototype is throwaway code that answers a question.</p></blockquote><p>The skills are on <a href="https://github.com/mattpocock/skills" target="_blank" rel="noopener">GitHub</a>.</p>` },
  { id: 4, title: "Spec and tickets", done: false, notes: "", html: "" },
  { id: 5, title: "Sandcastle", done: false, notes: "", html: "" },
  { id: 6, title: "Code review", done: false, notes: "", html: "" },
  { id: 7, title: "The full loop", done: false, notes: "", html: "" },
]

// Imitates typical newsletter HTML: nested layout tables, inline styles, tracking links, an image.
export const messyEmail = `<div style="background:#f4f4f4"><table width="100%" cellpadding="0"><tbody><tr><td align="center"><table width="600" style="font-family:Arial"><tbody>
<tr><td><img src="https://example.com/logo.png" width="120" alt="Logo"></td></tr>
<tr><td style="padding:24px"><h1 style="font-size:28px;color:#111">Sample lesson email</h1>
<p style="margin:0 0 16px"><span style="font-size:16px;color:#333">Start with <strong>one small task</strong> and read the <a href="https://example.com/track?u=1&amp;id=2" style="color:#0a58ca">setup guide</a>.</span></p>
<h2 style="font-size:20px">Install it</h2>
<pre style="background:#222;color:#fff;padding:12px"><code>npx example@latest init
npx example add button</code></pre>
<h2 style="font-size:20px">Then check</h2>
<ul style="padding-left:20px"><li style="color:#333">The command finished</li><li>The folder has a <code>config.json</code><ul><li>and it is not empty</li></ul></li></ul>
<ol><li><p>First step</p></li><li><p>Second step</p></li></ol>
</td></tr><tr><td style="font-size:12px;color:#999">You get this because you signed up. <a href="https://example.com/unsubscribe">Unsubscribe</a></td></tr>
</tbody></table></td></tr></tbody></table></div>`
