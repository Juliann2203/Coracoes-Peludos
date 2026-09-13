import type { AnimalStatus } from '../types'
const copy: Record<AnimalStatus, string> = { available: 'Disponível', in_process: 'Em processo', adopted: 'Adotado', archived: 'Arquivado' }
export function AnimalStatusBadge({ status }: { status: AnimalStatus }) { return <span className={`status ${status}`}>{copy[status]}</span> }
