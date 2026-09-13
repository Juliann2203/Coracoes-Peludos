import { SearchX } from 'lucide-react'
export function EmptyState({ children }: { children: React.ReactNode }) { return <div className="empty"><SearchX size={36}/><p>{children}</p></div> }
