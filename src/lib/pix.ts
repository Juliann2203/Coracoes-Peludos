import { isValidCnpj, isValidCpf } from './validators'

export const pixTypes = [
  { value: 'cpf', label: 'CPF' },
  { value: 'cnpj', label: 'CNPJ' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' },
  { value: 'random', label: 'Chave aleatória' }
] as const

export const pixTypeLabel = (type: string | null) => pixTypes.find(t => t.value === type)?.label ?? 'Chave Pix'

// Retorna a mensagem de erro, ou null quando a chave é válida para o tipo.
export function validatePixKey(type: string, key: string): string | null {
  const value = key.trim()
  if (type === 'cpf') return isValidCpf(value) ? null : 'CPF inválido.'
  if (type === 'cnpj') return isValidCnpj(value) ? null : 'CNPJ inválido.'
  if (type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : 'E-mail inválido.'
  if (type === 'phone') return /^\+?\d{10,13}$/.test(value.replace(/[\s()-]/g, '')) ? null : 'Telefone inválido. Use DDD + número.'
  if (type === 'random') return value.length >= 8 ? null : 'A chave aleatória parece curta demais.'
  return 'Selecione o tipo da chave.'
}
