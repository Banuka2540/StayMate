import { Link } from 'react-router-dom'
import { apiAssetUrl } from '../api'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { Icon } from './Icon'

export function StayCard({ stay, favorite, onFavorite, result = false }) {
  const revealRef = useScrollReveal()
  const slug = stay.slug || stay.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const place = stay.place || [
    stay.address?.area,
    stay.address?.city,
    stay.address?.district,
  ].filter(Boolean).join(', ')
  const price = stay.priceFrom ?? stay.price ?? 0
  const image = stay.images?.[0] || stay.image
  const imageSource = image
    ? image.startsWith('photo-')
      ? `https://images.unsplash.com/${image}?auto=format&fit=crop&w=1000&q=85`
      : apiAssetUrl(image)
    : null
  const amenities = stay.amenities || ['Wi-Fi', 'Furnished', 'Security']

  return (
    <article
      ref={revealRef}
      className="overflow-hidden rounded-[20px] border border-[#e2eae4] bg-white text-[#183c35] shadow-[0_8px_25px_rgba(28,66,55,0.07)] transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(28,66,55,0.14)]"
    >
      <div className={`${result ? 'h-[225px]' : 'h-[230px]'} relative overflow-hidden bg-[#dfe7e1]`}>
        <Link to={`/hostels/${slug}`} aria-label={`View ${stay.name}`}>
          {imageSource ? (
            <img
              className="h-full w-full object-cover transition duration-500 hover:scale-[1.035]"
              src={imageSource}
              alt={stay.alt || `${stay.name} exterior`}
            />
          ) : (
            <div className="grid h-full place-items-center bg-gradient-to-br from-[#dbe9df] to-[#b8cdbf] text-sm font-bold text-[#3d6857]">
              Image not available
            </div>
          )}
        </Link>
        <span className="absolute left-3.5 top-3.5 rounded-full border border-white/60 bg-white/95 px-2.5 py-1.5 text-[10px] font-extrabold text-[#26564c] shadow-sm">
          {stay.tag || 'Verified residence'}
        </span>
        {onFavorite && (
          <button
            type="button"
            className={`absolute right-3 top-3 grid h-[35px] w-[35px] place-items-center rounded-full border-0 bg-white text-[#45625a] shadow-[0_3px_12px_rgba(0,0,0,0.12)] ${favorite ? 'text-[#bc5b63]' : ''}`}
            onClick={() => onFavorite(stay.name)}
            aria-label={`${favorite ? 'Remove' : 'Save'} ${stay.name}`}
          >
            <Icon name="heart" size={19} />
          </button>
        )}
      </div>
      <div className="p-4 pb-3.5">
        <div className="flex justify-between gap-2 text-[10px] text-[#89958f]">
          <span>{place || 'Location not provided'}</span>
          <strong className="whitespace-nowrap text-[#324c45]">
            {Number(stay.rating) > 0 ? `★ ${stay.rating}` : 'New'}
          </strong>
        </div>
        <Link
          className="my-2 block text-[17px] tracking-[-.2px] text-[#1b463e] hover:text-[#4c8671]"
          to={`/hostels/${slug}`}
        >
          {stay.name}
        </Link>
        <p className="text-[11px] text-[#89958f]">
          {stay.distance || 'Approved student accommodation'}
        </p>
        <div className="flex gap-3.5 border-b border-[#e7ece9] py-3 text-[10px] text-[#526860]">
          {amenities.slice(0, 3).map((amenity) => (
            <span key={amenity}>{amenity}</span>
          ))}
        </div>
        <div className="flex items-baseline justify-between pt-3">
          <strong className="text-[15px] text-[#1c5045]">
            LKR {Number(price).toLocaleString('en-LK')}
          </strong>
          <span className="text-[10px] text-[#8c9692]">/ month</span>
        </div>
      </div>
    </article>
  )
}
