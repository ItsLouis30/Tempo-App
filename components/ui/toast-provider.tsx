"use client"

import * as React from "react"
import * as Toast from "@radix-ui/react-toast"

type ToastAction = {
  label: string
  onClick: () => void
}

type ToastContextType = {
  showToast: (title: string, description?: string, action?: ToastAction) => void
}

const ToastContext = React.createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState<string | undefined>()
  const [action, setAction] = React.useState<ToastAction | undefined>()

  function showToast(t: string, d?: string, a?: ToastAction) {
    setTitle(t)
    setDescription(d)
    setAction(a)
    setOpen(false) // reset
    requestAnimationFrame(() => setOpen(true))
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      <Toast.Provider swipeDirection="right">
        {children}

        <Toast.Root
          open={open}
          onOpenChange={setOpen}
          duration={action ? 7000 : undefined}
          className="fixed bottom-6 right-6 flex w-80 items-center justify-between gap-3 rounded-xl border border-zinc-700 bg-[hsl(var(--cardsound))] text-foreground p-4 shadow-2xl animate-in slide-in-from-top-2 fade-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-top-2 data-[state=closed]:fade-out"
        >
          <div className="min-w-0">
            <Toast.Title className="font-semibold">
              {title}
            </Toast.Title>
            {description && (
              <Toast.Description className="text-sm opacity-80 break-words line-clamp-3">
                {description}
              </Toast.Description>
            )}
          </div>
          {action && (
            <Toast.Action
              altText={action.label}
              onClick={action.onClick}
              className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-black transition-colors hover:bg-white/90"
            >
              {action.label}
            </Toast.Action>
          )}
        </Toast.Root>

        <Toast.Viewport />
      </Toast.Provider>
    </ToastContext.Provider>
  )
}

export function useRadixToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error("useRadixToast must be used within ToastProvider")
  return ctx
}
