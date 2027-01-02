
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, queryString } from '../api'
import { Icon } from '../components/Icon'
import { StayCard } from '../components/StayCard'
import { filterGroups } from '../data/stays'

const wrap =
  'mx-auto w-[calc(100%-36px)] max-w-[1450px] sm:w-[calc(100%-88px)]'

const button =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-0 bg-[#17443b] px-5 text-xs font-bold text-white shadow-[0_5px_14px_rgba(23,68,59,0.16)] transition hover:bg-[#246257]'

export function SearchPage({
  university,
  setUniversity,
  moveIn,
  setMoveIn,
  duration,
  setDuration,
  favorites,
  toggleFavorite,
}) {
  const [minimum, setMinimum] = useState('6000')
  const [maximum, setMaximum] = useState('35000')
  const [draftFilters, setDraftFilters] = useState([])
  const [activeFilters, setActiveFilters] = useState([])
  const [sort, setSort] = useState('Recommended')
  const [currentPage, setCurrentPage] = useState(1)
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState(university)
  const [responseState, setResponseState] = useState(null)
  const requestQuery = queryString({
    page: currentPage,
    limit: 4,
    minPrice: minimum || undefined,
    maxPrice: maximum || undefined,
    q: searchTerm.trim() || undefined,
    sort: sort === 'Price: low to high' ? 'price' : sort === 'Top rated' ? 'rating' : undefined,
    genderPreferences: activeFilters.filter((value) => filterGroups['Residence type'].includes(value)),
    roomTypes: activeFilters.filter((value) => filterGroups['Room type'].includes(value)),
    amenities: activeFilters.filter((value) => filterGroups['The essentials'].includes(value)),
  })
  const loading = responseState?.query !== requestQuery
  const error = loading ? '' : responseState.error
  const results = loading || error ? [] : responseState.items
  const resultsTotal = loading || error ? 0 : responseState.total
  const pageCount = loading || error ? 1 : responseState.pages

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    apiRequest(`/hostels${requestQuery}`, { signal: controller.signal })
      .then(({ items, pagination }) => {
        if (!active) return
        setResponseState({
          query: requestQuery,
          items,
          total: pagination.total,
          pages: Math.max(1, pagination.pages),
          error: '',
        })
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted) return
        setResponseState({
          query: requestQuery,
          items: [],
          total: 0,
          pages: 1,
          error: requestError.message,
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestQuery])

  // Toggle a filter
  const toggle = (value) => {
    setDraftFilters((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    )
  }

  // Update search
  const updateSearch = (event) => {
    event.preventDefault()

    setMessage(
      `Showing stays for ${university || 'your campus'} · ${
        moveIn
          ? new Date(`${moveIn}T00:00:00`).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : 'flexible move-in'
      } · ${duration}`
    )

    setCurrentPage(1)
    setSearchTerm(university)
  }

  // Clear filters
  const clear = () => {
    setDraftFilters([])
    setActiveFilters([])
    setMinimum('0')
    setMaximum('35000')
    setCurrentPage(1)
  }

  return (
    <main className={`${wrap} py-7 sm:py-10`}>

      {/* Breadcrumb navigation */}
      <div className="flex gap-2 text-[10px] text-[#8f9d96] sm:text-xs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/search">Explore</Link>
        <span>/</span>
        <span>Find your place near campus</span>
      </div>

      {/* Page heading */}
      <div className="my-6 sm:my-8">
        <h1 className="text-[29px] font-bold tracking-[-1.3px] text-[#17483e] sm:text-[38px]">
          Find your place near campus
        </h1>

        <p className="mt-2 text-xs text-[#718079] sm:text-sm">
          Thoughtfully verified hostels. A little less commute, a lot more student life.
        </p>
      </div>

      {/* Search form */}
      <form
        className="grid gap-3 rounded-[20px] border border-[#e2eae4] bg-white p-4 shadow-[0_12px_36px_rgba(28,66,55,0.07)] sm:grid-cols-4 sm:items-end sm:gap-4 sm:p-5"
        onSubmit={updateSearch}
      >
        {[
          [
            'University or location',
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              aria-label="University or location"
            />,
          ],
          [
            'Move-in date',
            <input
              type="date"
              value={moveIn}
              onChange={(e) => setMoveIn(e.target.value)}
              aria-label="Move-in date"
            />,
          ],
          [
            'Stay duration',
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              aria-label="Stay duration"
            >
              <option>3 months</option>
              <option>6 months</option>
              <option>9 months</option>
              <option>12 months</option>
            </select>,
          ],
        ].map(([label, input], i) => (
          <label
            className="grid gap-2 text-xs font-bold text-[#45564f]"
            key={label}
          >
            {label}

            <span className="flex min-h-12 items-center gap-2 rounded-[11px] border border-[#dce4df] bg-[#fbfcfa] px-3 font-normal text-[#4e736a]">
              <Icon
                name={
                  i === 0 ? 'pin' : i === 1 ? 'calendar' : 'home'
                }
              />
              {input}
            </span>
          </label>
        ))}

        <button className={button} type="submit">
          <Icon name="search" size={17} />
          Update search
        </button>
      </form>

      {message && (
        <p
          className="mt-3 rounded-lg border border-[#24483e] bg-[#10201c] p-3 text-[13px] text-[#c5ded3]"
          role="status"
        >
          {message}
        </p>
      )}

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[285px_minmax(0,1fr)]">

        {/* Filter sidebar */}
        <aside className="rounded-[18px] border border-[#e1e7e3] bg-white p-4 text-[#40554e] sm:p-5">

          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#485a53]">
              Make it your own
            </h2>

            <button
              type="button"
              className="text-xs text-[#487067]"
              onClick={clear}
            >
              Reset
            </button>
          </div>

          {/* Monthly budget */}
          <div className="border-t border-[#e8eeea] py-4">
            <h3 className="mb-3 text-[13px]">Monthly budget</h3>

            <p className="text-xs text-[#718079]">
              LKR {Number(minimum || 0).toLocaleString()} –{' '}
              {Number(maximum || 0).toLocaleString()}
            </p>

            <div className="my-4 h-1 bg-[#dceae3]" />

            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-bold">
                Minimum
                <input
                  className="mt-2 h-10 w-full rounded-lg border border-[#e0e6e2] px-2 text-sm"
                  type="number"
                  value={minimum}
                  min="0"
                  onChange={(e) => {
                    setMinimum(e.target.value)
                    setCurrentPage(1)
                  }}
                />
              </label>

              <label className="text-[11px] font-bold">
                Maximum
                <input
                  className="mt-2 h-10 w-full rounded-lg border border-[#e0e6e2] px-2 text-sm"
                  type="number"
                  value={maximum}
                  min="0"
                  onChange={(e) => {
                    setMaximum(e.target.value)
                    setCurrentPage(1)
                  }}
                />
              </label>
            </div>
          </div>

          {/* Filter groups */}
          {Object.entries(filterGroups).map(([group, values]) => (
            <div
              className="border-t border-[#e8eeea] py-4"
              key={group}
            >
              <h3 className="mb-2 text-[13px]">{group}</h3>

              {values.map((value) => (
                <label
                  className="flex min-h-[34px] items-center gap-2 text-xs"
                  key={value}
                >
                  <input
                    className="h-[17px] w-[17px] accent-[#18483e]"
                    type="checkbox"
                    checked={draftFilters.includes(value)}
                    onChange={() => toggle(value)}
                  />
                  {value}
                </label>
              ))}
            </div>
          ))}

          <button
            type="button"
            className={`${button} w-full`}
            onClick={() => {
              setActiveFilters(draftFilters)
              setCurrentPage(1)
            }}
          >
            Apply filters
          </button>
        </aside>

        {/* Search results */}
        <section>

          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#17483e] sm:text-2xl">
                {resultsTotal} places to call home
              </h2>

              <p className="text-xs text-[#718079]">
                Near {university || 'your university'} ·{' '}
                {moveIn
                  ? new Date(`${moveIn}T00:00:00`).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Flexible move-in'}
              </p>
            </div>

            <select
              className="h-10 rounded-lg border border-[#dce6e0] bg-white px-2 text-xs font-semibold"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setCurrentPage(1)
              }}
            >
              <option>Recommended</option>
              <option>Price: low to high</option>
              <option>Top rated</option>
            </select>
          </div>

          {/* Active filter tags */}
          <div className="flex min-h-12 flex-wrap gap-2 py-3">
            {activeFilters.map((filter) => (
              <button
                type="button"
                className="rounded-full bg-[#dcece4] px-2.5 py-1.5 text-[11px] font-bold text-[#31594f]"
                key={filter}
                onClick={() => {
                  setActiveFilters((current) =>
                    current.filter((item) => item !== filter)
                  )

                  setDraftFilters((current) =>
                    current.filter((item) => item !== filter)
                  )

                  setCurrentPage(1)
                }}
              >
                {filter} ×
              </button>
            ))}
          </div>

          {/* Hostel cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((stay) => (
              <StayCard
                key={stay._id}
                stay={stay}
                result
                favorite={(favorites || []).includes(stay.name)}
                onFavorite={toggleFavorite}
              />
            ))}

            {error && (
              <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 sm:col-span-2" role="alert">
                {error}
              </p>
            )}

            {loading && (
              <p className="p-4 text-sm text-[#718079] sm:col-span-2" role="status">
                Loading approved residences…
              </p>
            )}

            {!loading && !error && !results.length && (
              <div className="rounded-[18px] border border-[#dce4df] bg-white p-8 sm:col-span-2">
                <h3 className="font-bold">
                  No hostels match those filters
                </h3>

                <p className="my-3 text-sm text-[#798780]">
                  Try widening your budget or removing a filter.
                </p>

                <button
                  type="button"
                  className="rounded-lg border border-[#dbe6e0] px-4 py-2 text-xs font-bold"
                  onClick={clear}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {/* Pagination */}
          {pageCount > 1 && (
            <nav
              className="flex justify-center gap-2 py-5"
              aria-label="Results pages"
            >
              {Array.from({ length: pageCount }, (_, index) => (
                <button
                  type="button"
                  className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-bold ${
                    currentPage === index + 1
                      ? 'border-[#17443b] bg-[#17443b] text-white'
                      : 'border-[#dce7e1] bg-white text-[#345c52]'
                  }`}
                  key={index}
                  onClick={() => setCurrentPage(index + 1)}
                >
                  {index + 1}
                </button>
              ))}

              <button
                type="button"
                className="rounded-lg border border-[#dce7e1] bg-white px-3 text-xs font-bold"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(page + 1, pageCount)
                  )
                }
              >
                Next →
              </button>
            </nav>
          )}
        </section>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-[#8e9d95]">
        Every StayMate verified listing has been
        <br />
        reviewed by our local team.
      </p>
    </main>
  )
}
