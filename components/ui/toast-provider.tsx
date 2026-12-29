"use client"

import * as React from "react"
import * as Toast from "@radix-ui/react-toast"
import { motion } from "framer-motion"

type ToastAction = {
  label: string
  onClick: () => void
}

type ToastOptions = {
  action?: ToastAction
  /** Muestra una marca que se dibuja, para celebrar algo terminado. */
  celebrate?: boolean
}

type ToastContextType = {
  showToast: (title: string, description?: string, options?: ToastOptions) => void
}

const ToastContext = React.createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState<string | undefined>()
  const [{ action, celebrate }, setOptions] = React.useState<ToastOptions>({})

  function showToast(t: string, d?: string, options: ToastOptions = {}) {
    setTitle(t)
    setDescription(d)
    setOptions(options)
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
          {celebrate && <DrawnCheck />}
          <div className="min-w-0 flex-1">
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

function DrawnCheck() {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className="h-9 w-9 shrink-0 text-[#FCEE8E]">
      <motion.circle
        cx="18"
        cy="18"
        r="16"
        stroke="currentColor"
        strokeWidth="2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
      <motion.path
        d="M11 18.5l5 5 9.5-10.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.25, delay: 0.3, ease: "easeOut" }}
      />
    </svg>
  )
}

export function useRadixToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error("useRadixToast must be used within ToastProvider")
  return ctx
}
