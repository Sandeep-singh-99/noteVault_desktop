"use client"

import * as React from "react"
import { ChevronRightIcon, FileIcon, FolderIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

interface FileTreeContextValue {
  expandedPaths: Set<string>
  togglePath: (path: string) => void
  selectedPath?: string
  onSelect?: (path: string) => void
}

const FileTreeContext = React.createContext<FileTreeContextValue>({
  expandedPaths: new Set(),
  togglePath: () => {},
})

export interface FileTreeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  expanded?: Set<string>
  defaultExpanded?: Set<string>
  selectedPath?: string
  onSelect?: (path: string) => void
  onExpandedChange?: (expanded: Set<string>) => void
}

export function FileTree({
  expanded: expandedProp,
  defaultExpanded,
  selectedPath,
  onSelect,
  onExpandedChange,
  className,
  children,
  ...props
}: FileTreeProps) {
  const [internalExpanded, setInternalExpanded] = React.useState<Set<string>>(
    () => defaultExpanded ?? new Set()
  )
  const expandedPaths = expandedProp ?? internalExpanded

  const togglePath = React.useCallback(
    (path: string) => {
      const next = new Set(expandedPaths)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      if (expandedProp === undefined) {
        setInternalExpanded(next)
      }
      onExpandedChange?.(next)
    },
    [expandedPaths, expandedProp, onExpandedChange]
  )

  const contextValue = React.useMemo<FileTreeContextValue>(
    () => ({
      expandedPaths,
      togglePath,
      selectedPath,
      onSelect,
    }),
    [expandedPaths, togglePath, selectedPath, onSelect]
  )

  return (
    <FileTreeContext.Provider value={contextValue}>
      <div
        role="tree"
        className={cn("flex flex-col text-sm", className)}
        {...props}
      >
        {children}
      </div>
    </FileTreeContext.Provider>
  )
}

export interface FileTreeFolderProps extends React.HTMLAttributes<HTMLDivElement> {
  path: string
  name: string
}

export function FileTreeFolder({
  path,
  name,
  className,
  children,
  ...props
}: FileTreeFolderProps) {
  const { expandedPaths, togglePath } = React.useContext(FileTreeContext)
  const isExpanded = expandedPaths.has(path)

  return (
    <Collapsible
      open={isExpanded}
      onOpenChange={() => togglePath(path)}
      className={className}
      {...props}
    >
      <CollapsibleTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start font-normal aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50"
          />
        }
      >
        <ChevronRightIcon className="transition-transform group-data-panel-open/button:rotate-90" />
        <FolderIcon />
        <span className="truncate">{name}</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-4 flex flex-col" role="group">
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export interface FileTreeFileProps extends React.HTMLAttributes<HTMLDivElement> {
  path: string
  name: string
}

export function FileTreeFile({
  path,
  name,
  className,
  children,
  ...props
}: FileTreeFileProps) {
  const { selectedPath, onSelect } = React.useContext(FileTreeContext)
  const isSelected = selectedPath === path

  const childArray = React.Children.toArray(children)
  const actionChildren = childArray.filter(
    (child) => React.isValidElement(child) && child.type === FileTreeActions
  )
  const contentChildren = childArray.filter(
    (child) => !(React.isValidElement(child) && child.type === FileTreeActions)
  )

  const button = (
    <Button
      variant="ghost"
      size="sm"
      className={cn(
        "w-full flex-1 justify-start font-normal",
        isSelected && "bg-accent text-accent-foreground",
        actionChildren.length === 0 && className
      )}
      aria-current={isSelected ? "true" : undefined}
      onClick={() => onSelect?.(path)}
    >
      {contentChildren.length > 0 ? (
        contentChildren
      ) : (
        <>
          <FileIcon />
          <span className="truncate">{name}</span>
        </>
      )}
    </Button>
  )

  if (actionChildren.length === 0) {
    return button
  }

  return (
    <div className={cn("flex items-center gap-1", className)} {...props}>
      {button}
      {actionChildren}
    </div>
  )
}

export function FileTreeIcon({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("inline-flex shrink-0 items-center", className)} {...props}>
      {children}
    </span>
  )
}

export function FileTreeName({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("truncate", className)} {...props}>
      {children}
    </span>
  )
}

export function FileTreeActions({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("ml-auto flex shrink-0 items-center gap-1", className)}
      {...props}
    >
      {children}
    </div>
  )
}
