import { Heart } from 'lucide-react'
export function Footer() { return <footer><div className="brand"><span><Heart size={18} fill="currentColor"/></span>PetAdoption</div><p>Mais que adoção: cuidado, solidariedade e conexão.</p><p className="muted">© {new Date().getFullYear()} PetAdoption. Feito para aproximar lares e animais.</p></footer> }
