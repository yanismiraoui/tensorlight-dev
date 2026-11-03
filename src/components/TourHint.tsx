/** The corner hint on a visualisation: a live tour indicator, or the idle hint plus a replay button. */
export default function TourHint({
  tour,
  idle,
  className = '',
}: {
  tour: { on: boolean; play: () => void; canPlay: boolean }
  idle: string
  className?: string
}) {
  return tour.on ? (
    <span className={`splat__hint tour-hint mono ${className}`}>
      <span className="tour-hint__rec" />
      <span className="tour-hint__text">Auto tour · click anything to take over</span>
    </span>
  ) : (
    <span className={`splat__hint tour-hint mono ${className}`}>
      <span className="tour-hint__text">{idle}</span>
      {tour.canPlay && (
        <button className="tour-hint__play mono" onClick={tour.play}>
          ▶ Tour
        </button>
      )}
    </span>
  )
}
