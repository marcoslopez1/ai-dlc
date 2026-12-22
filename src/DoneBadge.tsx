import { Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function DoneBadge() {
  return (
    <Badge variant="secondary">
      <Check /> Done
    </Badge>
  )
}
