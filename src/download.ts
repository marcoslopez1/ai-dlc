export function downloadJson(data: object, name: string): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  // Some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
