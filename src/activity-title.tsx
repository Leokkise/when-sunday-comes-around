import { ui } from './ui-classes'

export function ActivityTitle({ children, className = 'activity-top-title' }: { children: string; className?: string }) {
  return <h1 className={ui(`activity-title ${className}`)}>
    <span className={ui('ink-wiggle block whitespace-normal')}>{children}</span>
  </h1>
}
