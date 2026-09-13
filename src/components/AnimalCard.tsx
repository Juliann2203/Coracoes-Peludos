import type { Animal } from '../types'
import { AnimalStatusBadge } from './AnimalStatusBadge'
import { MapPin, PawPrint } from 'lucide-react'
const fallback = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80'
export function AnimalCard({ animal }: { animal: Animal }) {
  const photo = animal.photo_url ?? fallback
  return <article className="animal-card"><img src={photo} alt={`Foto de ${animal.name}`} /><div className="animal-card-body"><div className="card-row"><h3>{animal.name}</h3><AnimalStatusBadge status={animal.status}/></div><p className="facts"><PawPrint size={15}/>{animal.species === 'dog' ? 'Cachorro' : 'Gato'} · {animal.size === 'small' ? 'Porte pequeno' : animal.size === 'medium' ? 'Porte médio' : 'Porte grande'}</p><p className="facts">{animal.age} {animal.age === 1 ? 'ano' : 'anos'} · {animal.gender === 'female' ? 'Fêmea' : 'Macho'}</p><p className="facts"><MapPin size={15}/>{animal.city} · {animal.state}</p><a className="button outline" href={`/animais/${animal.id}`}>Conhecer</a></div></article>
}
