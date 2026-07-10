import { toHex } from '../core/cpu/utils';
import type { ListingLine } from '../core/cpu/types';

interface ListingViewProps {
  listing: ListingLine[];
  activeAddress: number | null;
}

export function ListingView({ listing, activeAddress }: ListingViewProps) {
  return (
    <div className="listing">
      {listing.map((line) => {
        const isActive = line.address !== null && line.address === activeAddress;
        return (
          <article
            className={`listing__row ${isActive ? 'listing__row--active' : ''}`}
            key={`${line.lineNumber}-${line.text}`}
          >
            <span className="listing__line">{line.lineNumber.toString().padStart(2, '0')}</span>
            <span className="listing__addr">
              {line.address === null ? '··' : `0x${toHex(line.address)}`}
            </span>
            <span className="listing__cells">
              {line.cells.length > 0 ? line.cells.map((cell) => `0x${toHex(cell)}`).join(' ') : '—'}
            </span>
            <code className="listing__text">{line.text || ' '}</code>
          </article>
        );
      })}
    </div>
  );
}
