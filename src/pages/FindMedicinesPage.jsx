import { useMemo, useState } from 'react';
import { useMedShare } from '../hooks/useMedShare';
import { FilterIcon, SearchIcon } from '../components/common/Icons';
import { MedicineCard } from '../components/medicines/MedicineCard';
import { RequestAssistanceModal } from '../components/medicines/RequestAssistanceModal';

/**
 * Searchable and filterable catalog of verified partner medicine inventory.
 */
export function FindMedicinesPage() {
  const {
    listings,
    listingsLoading,
    listingsError,
    listingsSource,
    refreshPublicInventory,
    searchQuery,
    setSearchQuery,
  } = useMedShare();
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [orgTypeFilter, setOrgTypeFilter] = useState('All');
  const [selectedListing, setSelectedListing] = useState(null);

  const locations = useMemo(
    () => ['All', ...Array.from(new Set(listings.map((item) => item.location)))],
    [listings]
  );

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.strength.toLowerCase().includes(q) ||
        item.organizationName.toLowerCase().includes(q);

      const matchesAvailability =
        availabilityFilter === 'All' || item.availability === availabilityFilter;
      const matchesLocation = locationFilter === 'All' || item.location === locationFilter;
      const matchesOrgType =
        orgTypeFilter === 'All' || item.organizationType === orgTypeFilter;

      return matchesSearch && matchesAvailability && matchesLocation && matchesOrgType;
    });
  }, [listings, searchQuery, availabilityFilter, locationFilter, orgTypeFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setAvailabilityFilter('All');
    setLocationFilter('All');
    setOrgTypeFilter('All');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Partner Assistance Directory
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Find Medicines
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {listingsSource === 'supabase'
              ? 'Live available stock from verified hospitals, pharmacies, and NGOs.'
              : 'Showing demo reference listings until inventory migration 003 is deployed.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-clinical-100 bg-clinical-50 px-3.5 py-2 text-xs font-medium text-clinical-900">
            {filteredListings.length} of {listings.length} listings shown
          </div>
          <button
            type="button"
            onClick={() => refreshPublicInventory()}
            disabled={listingsLoading}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="find-med-search" className="sr-only">
              Search by medicine name
            </label>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="find-med-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicine name, category, or partner..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-availability" className="sr-only">
              Filter by availability
            </label>
            <select
              id="filter-availability"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            >
              <option value="All">All Availability</option>
              <option value="Available">Available</option>
              <option value="Low Stock">Low Stock</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-location" className="sr-only">
              Filter by location
            </label>
            <select
              id="filter-location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Locations / Batches' : loc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-org-type" className="sr-only">
              Filter by organization type
            </label>
            <select
              id="filter-org-type"
              value={orgTypeFilter}
              onChange={(e) => setOrgTypeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            >
              <option value="All">All Partners</option>
              <option value="Hospital">Hospitals</option>
              <option value="Pharmacy">Pharmacies</option>
              <option value="NGO">NGOs</option>
            </select>
          </div>
        </div>

        {(searchQuery ||
          availabilityFilter !== 'All' ||
          locationFilter !== 'All' ||
          orgTypeFilter !== 'All') && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <FilterIcon className="h-3.5 w-3.5 text-emerald-600" />
              Active filters applied
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {listingsLoading ? (
        <p className="mt-8 text-sm text-slate-500">Loading verified inventory...</p>
      ) : listingsError ? (
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950">
          {listingsError}
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((listing) => (
            <MedicineCard
              key={listing.id}
              listing={listing}
              onRequest={(item) => setSelectedListing(item)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            {listings.length === 0
              ? 'No verified organization inventory listed yet'
              : 'No matching verified medicines found'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {listings.length === 0
              ? 'Verified hospitals, pharmacies, and NGOs can publish available stock from their Organization Workspace.'
              : 'Try clearing one of your filters to view all available listings.'}
          </p>
          {listings.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      <RequestAssistanceModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  );
}
