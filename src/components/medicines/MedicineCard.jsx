import {
  BuildingIcon,
  CalendarIcon,
  MapPinIcon,
  PillIcon,
  ShieldCheckIcon,
} from '../common/Icons';
import { StatusBadge } from '../common/StatusBadge';

/**
 * Reusable medicine assistance listing card displaying verified partner details.
 */
export function MedicineCard({ listing, onRequest }) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-100">
              <PillIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold tracking-wide text-clinical-700 uppercase">
                {listing.category}
              </span>
              <h3 className="font-display text-base font-bold text-slate-900">
                {listing.name}{' '}
                <span className="font-semibold text-emerald-700">{listing.strength}</span>
              </h3>
            </div>
          </div>
          <StatusBadge label={listing.availability} />
        </div>

        <p className="mt-2.5 text-xs text-slate-500">{listing.dosageForm}</p>

        {/* Verified Partner & Location Details */}
        <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-600">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <BuildingIcon className="h-3.5 w-3.5 shrink-0 text-clinical-600" />
              <span className="truncate">{listing.organizationName}</span>
            </span>
            <StatusBadge label={listing.organizationType} className="shrink-0" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-slate-600">
              <MapPinIcon className="h-3.5 w-3.5 text-slate-400" />
              {listing.location}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
              Exp: {listing.expiryDate}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Metadata & Action */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs font-semibold text-slate-900">
            {listing.unitsAvailable} units available
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-emerald-600" />
            {listing.prescriptionRequired ? 'Prescription required' : 'OTC · Partner screened'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRequest(listing)}
          className="shrink-0 cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Request Assistance
        </button>
      </div>
    </article>
  );
}
