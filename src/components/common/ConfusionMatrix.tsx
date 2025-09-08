interface ConfusionMatrixProps {
  truePositive?: number;
  falseNegative?: number;
  falsePositive?: number;
  trueNegative?: number;
}

export const ConfusionMatrix = ({
  truePositive,
  falseNegative,
  falsePositive,
  trueNegative,
}: ConfusionMatrixProps) => {
  const items = [
    { label: "True Positive", value: truePositive },
    { label: "False Negative", value: falseNegative },
    { label: "False Positive", value: falsePositive },
    { label: "True Negative", value: trueNegative },
  ];

  return (
    <div className="w-full h-full flex items-center justify-center p-[clamp(0.35rem,1cqi,0.75rem)]">
      <div className="grid grid-cols-2 gap-[clamp(0.25rem,1cqi,0.75rem)] w-full h-full">
        {items.map((item, index) => (
          <div
            key={index}
            className="flex flex-col items-center justify-center bg-white/10 rounded-lg
                       p-[clamp(0.75rem,1cqi,0.75rem)]"
          >
            {/* Value */}
            <span
              className="font-smooch font-bold text-center
                         [font-size:clamp(0.75rem,7cqi,3rem)]"
            >
              {item.value}
            </span>

            {/* Label */}
            <span
              className="font-roboto font-bold text-gray-300 text-center
                         [font-size:clamp(0.5rem,1.5cqi,1rem)]"
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
``