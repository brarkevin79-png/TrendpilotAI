"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Check, ChevronDown, ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"

const SelectCtx = React.createContext(null)

const TRIGGER_CLASSES =
  "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1"

// Flattens an item's children to plain text so the closed trigger can show the
// selected label on phones, where Radix keeps that mapping internally.
function toText(node) {
  if (node === null || node === undefined || node === false) return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(toText).join("")
  if (React.isValidElement(node)) return toText(node.props?.children)
  return ""
}

function useIsMobile() {
  const [mobile, setMobile] = React.useState(false)
  React.useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)")
    const sync = () => setMobile(query.matches)
    sync()
    query.addEventListener("change", sync)
    return () => query.removeEventListener("change", sync)
  }, [])
  return mobile
}

function Select({ value, defaultValue, onValueChange, disabled, children, ...props }) {
  const mobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const [labels, setLabels] = React.useState({})
  const register = React.useCallback((itemValue, label) => {
    setLabels((prev) => (prev[itemValue] === label ? prev : { ...prev, [itemValue]: label }))
  }, [])

  if (!mobile) {
    return (
      <SelectPrimitive.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        {...props}>
        {children}
      </SelectPrimitive.Root>
    )
  }

  return (
    <SelectCtx.Provider
      value={{ value: value !== undefined ? value : defaultValue, onValueChange, disabled, open, setOpen, labels, register }}>
      <span className="contents">{children}</span>
    </SelectCtx.Provider>
  )
}

const SelectGroup = SelectPrimitive.Group

const SelectValue = ({ className, placeholder, ...props }) => {
  const ctx = React.useContext(SelectCtx)
  if (!ctx) {
    return <SelectPrimitive.Value className={className} placeholder={placeholder} {...props} />
  }
  const label = ctx.value === undefined || ctx.value === null ? "" : ctx.labels[ctx.value]
  return (
    <span className={cn("line-clamp-1 text-left", !label && "text-muted-foreground", className)}>
      {label || placeholder || ""}
    </span>
  )
}
SelectValue.displayName = "SelectValue"

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => {
  const ctx = React.useContext(SelectCtx)
  if (ctx) {
    return (
      <button
        type="button"
        ref={ref}
        disabled={ctx.disabled}
        onClick={() => ctx.setOpen(true)}
        className={cn(TRIGGER_CLASSES, "max-sm:min-h-11", className)}
        {...props}>
        {children}
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
      </button>
    )
  }
  return (
    <SelectPrimitive.Trigger ref={ref} className={cn(TRIGGER_CLASSES, className)} {...props}>
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
})
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName

const SelectContent = React.forwardRef(({ className, children, position = "popper", ...props }, ref) => {
  const ctx = React.useContext(SelectCtx)

  if (ctx) {
    return (
      <>
        <span className="hidden" aria-hidden="true">
          {children}
        </span>
        <DialogPrimitive.Root open={ctx.open} onOpenChange={ctx.setOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
            <DialogPrimitive.Content
              style={{ paddingBottom: "max(16px, calc(env(safe-area-inset-bottom, 0px) + 12px))" }}
              className={cn(
                "fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-[#0A0F22] p-2 text-white shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
                className
              )}>
              <DialogPrimitive.Title className="px-3 pb-1.5 pt-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Choose an option
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Pick one of the options below.</DialogPrimitive.Description>
              <div className="space-y-1">{children}</div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </>
    )
  }

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={cn(
          "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        {...props}>
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn("p-1", position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]")}>
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
})
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef(({ className, children, ...props }, ref) => {
  const ctx = React.useContext(SelectCtx)
  if (ctx) {
    return (
      <div className={cn("px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500", className)}>
        {children}
      </div>
    )
  }
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={cn("px-2 py-1.5 text-sm font-semibold", className)}
      {...props}>
      {children}
    </SelectPrimitive.Label>
  )
})
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef(({ className, children, value, disabled, ...props }, ref) => {
  const ctx = React.useContext(SelectCtx)
  const label = React.useMemo(() => toText(children), [children])

  React.useEffect(() => {
    if (ctx && value !== undefined) ctx.register(value, label)
  }, [ctx, value, label])

  if (ctx) {
    const selected = ctx.value === value
    return (
      <button
        type="button"
        ref={ref}
        disabled={disabled}
        onClick={() => {
          ctx.onValueChange?.(value)
          ctx.setOpen(false)
        }}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors",
          selected ? "bg-brand/15 text-white" : "text-slate-300 hover:bg-white/[0.06]",
          disabled && "pointer-events-none opacity-50",
          className
        )}>
        <span className="truncate">{children}</span>
        {selected && <Check className="h-4 w-4 shrink-0 text-brand" />}
      </button>
    )
  }

  return (
    <SelectPrimitive.Item
      ref={ref}
      value={value}
      disabled={disabled}
      className={cn(
        "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}>
      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
})
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef(({ className, ...props }, ref) => {
  const ctx = React.useContext(SelectCtx)
  if (ctx) return <div className={cn("my-1 h-px bg-white/10", className)} />
  return (
    <SelectPrimitive.Separator
      ref={ref}
      className={cn("-mx-1 my-1 h-px bg-muted", className)}
      {...props} />
  )
})
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}