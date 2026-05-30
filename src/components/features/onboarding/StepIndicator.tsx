type Props = {
  currentStep: 1 | 2 | 3;
};

export function StepIndicator({ currentStep }: Props) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">Step {currentStep} of 3</span>
      <div className="flex items-center gap-1.5">
        {([1, 2, 3] as const).map((step) => (
          <div
            key={step}
            className={`h-2 w-2 rounded-full transition-colors ${
              step <= currentStep ? "bg-foreground" : "bg-muted"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
