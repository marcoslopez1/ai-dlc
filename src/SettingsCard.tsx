import { Card, CardContent } from "@/components/ui/card"

type Props = { id: string; title: string; actions: React.ReactNode; message?: React.ReactNode; children: React.ReactNode }

/** A section of Settings with text on the left, buttons on the right and room for a message below. */
export function SettingsCard({ id, title, actions, message, children }: Props) {
  return (
    <Card asChild>
      <section aria-labelledby={id}>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex min-w-0 flex-1 basis-80 flex-col gap-1.5 text-sm">
              <h2 id={id} className="text-base font-semibold">
                {title}
              </h2>
              {children}
            </div>
            <div className="flex flex-wrap gap-2">{actions}</div>
          </div>
          {message}
        </CardContent>
      </section>
    </Card>
  )
}
