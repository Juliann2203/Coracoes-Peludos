// Conversas e visitas entre adotante e ONG. As permissões são garantidas pelo RLS.
import { supabase } from '../lib/supabase'
import type { ChatMessage, ConversationSummary, Visit, VisitStatus } from '../types'

function db() {
  if (!supabase) throw new Error('Supabase não configurado. Confira o arquivo .env.')
  return supabase
}

export async function getMyConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await db().rpc('get_my_conversations')
  if (error) throw error
  return ((data ?? []) as (Omit<ConversationSummary, 'unread_count'> & { unread_count: number | string })[]).map(c => ({ ...c, unread_count: Number(c.unread_count) }))
}

export async function getMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await db().from('messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true })
  if (error) throw error
  return data as ChatMessage[]
}

export async function sendMessage(conversationId: string, senderProfileId: string, content: string): Promise<ChatMessage> {
  const { data, error } = await db().from('messages').insert({ conversation_id: conversationId, sender_id: senderProfileId, content: content.trim() }).select('*').single()
  if (error) throw error.code === '42501' ? new Error('Esta conversa foi encerrada e não aceita novas mensagens.') : error
  return data as ChatMessage
}

export async function markMessagesRead(conversationId: string, myProfileId: string): Promise<void> {
  const { error } = await db().from('messages').update({ read_at: new Date().toISOString() }).eq('conversation_id', conversationId).is('read_at', null).neq('sender_id', myProfileId)
  if (error) throw error
}

// Mensagens novas em tempo real. Devolve a função que cancela a inscrição.
export function subscribeToMessages(conversationId: string, onInsert: (message: ChatMessage) => void): () => void {
  const client = db()
  const channel = client.channel(`messages:${conversationId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      payload => onInsert(payload.new as ChatMessage))
    .subscribe()
  return () => { void client.removeChannel(channel) }
}

/* ---------- Visitas ---------- */
export async function getVisits(interestId: string): Promise<Visit[]> {
  const { data, error } = await db().from('visits').select('id,interest_id,proposed_by,scheduled_at,note,status').eq('interest_id', interestId).order('scheduled_at', { ascending: true })
  if (error) throw error
  return data as Visit[]
}

export async function proposeVisit(interestId: string, profileId: string, scheduledAtIso: string, note: string): Promise<void> {
  const { error } = await db().from('visits').insert({ interest_id: interestId, proposed_by: profileId, scheduled_at: scheduledAtIso, note: note.trim() || null })
  if (!error) return
  if (error.code === '42501') throw new Error('Não foi possível propor a visita: o pedido precisa estar em andamento e a data no futuro.')
  throw error
}

export async function updateVisitStatus(id: string, status: VisitStatus): Promise<void> {
  const { data, error } = await db().from('visits').update({ status }).eq('id', id).select('id')
  if (error) throw error.code === '42501' ? new Error(error.message) : error
  if (!data?.length) throw new Error('Não foi possível atualizar a visita. Recarregue a página e tente de novo.')
}
