# Design system

Use [shadcn/ui](https://ui.shadcn.com) (new-york style, neutral theme) with Tailwind CSS and Lucide icons.

- Build screens from shadcn/ui components before writing custom ones.
- Use the theme's colour variables (`bg-background`, `text-muted-foreground`), never fixed colours, so light and dark mode both work.
- The colour values in `src/index.css` come from the Course Tracker design and differ from the stock neutral theme in places. Keep them.
- `src/components/ui/sidebar.tsx` leaves out the stock Ctrl/Cmd+B shortcut, because the sidebar is fixed and editors use that key for bold.
- Follow the system's light or dark setting until the learner uses the theme button, then keep their choice (#10).
- Font: Geist, with Geist Mono for code.
