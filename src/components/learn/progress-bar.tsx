export function ProgressBar({ done, total, className }: { done: number; total: number; className?: string }) {
  return (
    <div className={className}>
      <p className="text-sm text-espresso-700" data-testid="learn-progress">
        {done} of {total} steps completed
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-beige" role="progressbar" aria-label="Steps completed" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className="h-full rounded-full bg-sage" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}
