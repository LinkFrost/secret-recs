const BULBS = 100;

export const FestiveLights = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-x-0 top-full hidden overflow-hidden festive:block"
  >
    <div className="flex w-max items-start border-t border-foreground/25 pt-1">
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className="light-bulb" />
      ))}
    </div>
  </div>
);
