import { memo } from "react";
import { MapPin, Navigation, X } from "lucide-react";
import { customPinMapsUrl, type CustomPin } from "../pass6";

type Props = {
  pin: CustomPin;
  isGuest: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
};

function CustomPinCard({ pin, isGuest, onClose, onDelete }: Props) {
  return (
    <aside className="card custom-card" aria-live="polite" data-custom-card={pin.id}>
      <div className="card-grip" />
      <button type="button" className="card-close" aria-label="Close card" onClick={onClose}>
        <X size={17} strokeWidth={2} />
      </button>
      {pin.photo && <img className="custom-card-photo" src={pin.photo} alt={pin.title} />}
      <div className="card-kicker">
        <span className="tag">
          <MapPin size={12} strokeWidth={1.8} />
          Dropped pin · {pin.category === "sight" ? "Sight" : pin.category[0].toUpperCase() + pin.category.slice(1)}
        </span>
        {pin.createdBy && <span className="badge">by {pin.createdBy === "david" ? "David" : "Ale"}</span>}
      </div>
      <h2>{pin.title}</h2>
      <p className="card-address">
        <MapPin size={14} strokeWidth={1.8} />
        <span>
          {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
        </span>
      </p>
      {pin.note && <p className="card-tip">{pin.note}</p>}
      <div className="card-actions custom-card-actions">
        <a className="btn" href={customPinMapsUrl(pin)} target="_blank" rel="noreferrer">
          <Navigation size={15} strokeWidth={2} />
          Open in Google Maps
        </a>
        {!isGuest && (
          <button type="button" className="btn btn-danger" data-custom-delete onClick={() => onDelete(pin.id)}>
            Delete pin
          </button>
        )}
      </div>
    </aside>
  );
}

export default memo(CustomPinCard);
