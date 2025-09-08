interface CurvedBoxProps {
  title: string;
  value: string;
  className?: string;
  titleClassName?: string;
  valueClassName?: string;
  link?: string; // optional link
}

export const TimeMetricBox = ({
  title,
  value,
  className,
  titleClassName,
  valueClassName,
  link,
}: CurvedBoxProps) => {
  const content = (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl shadow-md p-4 bg-white/5 border border-white/10 backdrop-blur text-slate-200 flex-1 ${className}`}
    >
      {/* Title (scales from 0.75rem → 1.5rem) */}
      <h3
        className={`text-center font-semibold 
          [font-size:clamp(0.75rem,1vw,1.5rem)] 
          ${titleClassName}`}
      >
        {title}
      </h3>

      {/* Value (scales from 1.5rem → 4rem) */}
      <p
        className={`text-center mt-2 font-extrabold 
          [font-size:clamp(1.5rem,3vw,4rem)] 
          ${valueClassName}`}
      >
        {value}
      </p>
    </div>
  );

  return link ? (
    <a href={link} className="block">
      {content}
    </a>
  ) : (
    content
  );
};
