import { memo } from "react";
import { MapPin, X } from "lucide-react";

export type StoryPin = {
  id: string;
  title: string;
  neighborhood: string;
  lat: number;
  lng: number;
  era: string;
  hook: string;
  story: string;
  tryIt: string;
};

type Props = {
  story: StoryPin;
  onClose: () => void;
};

function StoryCard({ story, onClose }: Props) {
  return (
    <aside className="card story-card" aria-live="polite" aria-label={story.title} data-story-card={story.id}>
      <div className="card-grip" aria-hidden="true" />
      <button type="button" className="card-close" aria-label="Close story" onClick={onClose}>
        <X size={17} strokeWidth={2} />
      </button>
      <div className="story-card-body">
        <span className="story-era">{story.era}</span>
        <h2>{story.title}</h2>
        <p className="story-hood">
          <MapPin size={13} strokeWidth={2} /> {story.neighborhood}
        </p>
        <p className="story-hook">{story.hook}</p>
        <p className="story-text">{story.story}</p>
        <div className="story-tryit">
          <strong>Try it together</strong>
          <p>{story.tryIt}</p>
        </div>
      </div>
    </aside>
  );
}

export default memo(StoryCard);
