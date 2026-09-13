import { z } from 'zod'

const onlyNumbers = (value: string) => value.replace(/\D/g, '')
export function isValidCpf(value: string) {
  const cpf = onlyNumbers(value)
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false
  const digit = (base: string, factor: number) => { let sum = 0; for (const n of base) sum += Number(n) * factor--; const rest = (sum * 10) % 11; return rest === 10 ? 0 : rest }
  return digit(cpf.slice(0, 9), 10) === Number(cpf[9]) && digit(cpf.slice(0, 10), 11) === Number(cpf[10])
}
export function isValidCnpj(value: string) {
  const cnpj = onlyNumbers(value)
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1+$/.test(cnpj)) return false
  const check = (digits: string) => { let weight = digits.length - 7; let sum = 0; for (const n of digits) { sum += Number(n) * weight; weight = weight === 2 ? 9 : weight - 1 } const r = sum % 11; return r < 2 ? 0 : 11 - r }
  return check(cnpj.slice(0, 12)) === Number(cnpj[12]) && check(cnpj.slice(0, 13)) === Number(cnpj[13])
}
export const adopterSignupSchema = z.object({ name: z.string().min(3, 'Informe seu nome completo.'), email: z.string().email('E-mail inválido.'), cpf: z.string().refine(isValidCpf, 'CPF inválido.'), birthDate: z.string().refine(value => new Date(value) <= new Date(new Date().setFullYear(new Date().getFullYear() - 18)), 'Você precisa ter pelo menos 18 anos.'), password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.') })
export const organizationSignupSchema = z.object({ name: z.string().min(3), email: z.string().email('E-mail inválido.'), cnpj: z.string().refine(isValidCnpj, 'CNPJ inválido.'), cep: z.string().min(8, 'CEP inválido.'), city: z.string().min(2), state: z.string().length(2), address: z.string().min(4), foundationDate: z.string(), password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.') })
export const interestSchema = z.object({ housingType: z.string().min(1, 'Selecione o tipo de moradia.'), hasOtherAnimals: z.string().min(1, 'Informe se possui outros animais.'), experience: z.string().min(2, 'Conte brevemente sobre sua experiência.'), message: z.string().max(600).optional() })
export const donationSchema = z.object({ amount: z.coerce.number().min(10, 'Informe um valor de pelo menos R$ 10,00.') })
