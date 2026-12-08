import type { Animal } from '../types'
import { AnimalStatusBadge } from './AnimalStatusBadge'
import { SafeImage } from './SafeImage'
import { MapPin, PawPrint } from 'lucide-react'
export function AnimalCard({ animal }: { animal: Animal }) {
  return <article className="animal-card"><SafeImage src={animal.photo_url} alt={`Foto de ${animal.name}`}/><div className="animal-card-body"><div className="card-row"><h3>{animal.name}</h3><AnimalStatusBadge status={animal.status}/></div><p className="facts"><PawPrint size={15}/>{animal.species === 'dog' ? 'Cachorro' : 'Gato'} · {animal.size === 'small' ? 'Porte pequeno' : animal.size === 'medium' ? 'Porte médio' : 'Porte grande'}</p><p className="facts">{animal.age} {animal.age === 1 ? 'ano' : 'anos'} · {animal.gender === 'female' ? 'Fêmea' : 'Macho'}</p><p className="facts"><MapPin size={15}/>{animal.city} · {animal.state}</p><a className="button outline" href={`/animais/${animal.id}`}>Conhecer</a></div></article>
}
