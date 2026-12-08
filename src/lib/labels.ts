import type { InterestStatus } from '../types'

export const interestStatusLabel: Record<InterestStatus, string> = {
  pending: 'Aguardando análise',
  in_conversation: 'Em conversa',
  visit_scheduled: 'Visita agendada',
  approved: 'Adoção aprovada',
  rejected: 'Não aprovado',
  cancelled: 'Cancelado'
}

export const interestStatusHelp: Record<InterestStatus, string> = {
  pending: 'A ONG ainda vai analisar o seu pedido.',
  in_conversation: 'A ONG está em contato com você para conhecer melhor o seu perfil.',
  visit_scheduled: 'Uma visita foi combinada. Fique atento ao contato da ONG.',
  approved: 'Parabéns! A ONG aprovou a adoção.',
  rejected: 'A ONG não seguiu com este pedido. Que tal conhecer outros animais?',
  cancelled: 'Você cancelou este interesse.'
}

export const activeInterestStatuses: InterestStatus[] = ['pending', 'in_conversation', 'visit_scheduled']
export const isActiveInterest = (status: InterestStatus) => activeInterestStatuses.includes(status)

export const speciesLabel = { dog: 'Cachorro', cat: 'Gato' } as const
export const sizeLabel = { small: 'Pequeno', medium: 'Médio', large: 'Grande' } as const
export const genderLabel = { male: 'Macho', female: 'Fêmea' } as const
export const animalStatusLabel = { available: 'Disponível', in_process: 'Em processo', adopted: 'Adotado', archived: 'Arquivado' } as const

export const housingOptions = ['Casa com quintal', 'Casa sem quintal', 'Apartamento', 'Chácara ou sítio', 'Outro']

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

export const visitStatusLabel = { proposed: 'Aguardando confirmação', confirmed: 'Confirmada', cancelled: 'Cancelada', completed: 'Realizada' } as const
export const donationStatusLabel = { pending: 'Aguardando confirmação da ONG', confirmed: 'Confirmada', cancelled: 'Cancelada' } as const
export const brl = (value: number) => Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatDateTime = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
// conversas ficam abertas enquanto o pedido estiver em andamento (ou aprovado, para combinar a entrega)
export const chatOpenStatuses: InterestStatus[] = ['in_conversation', 'visit_scheduled', 'approved']
