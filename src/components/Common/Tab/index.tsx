// shortcut: stand-in for the repo's TabsBar.
export default function TabsBar({ value, onChange, labels }: { value: number; onChange: (value: number) => void; labels: string[]; centered?: boolean }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 border-b">
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={index === value}
          className={`px-3 py-2 text-sm ${index === value ? "border-b-2 border-foreground font-medium" : "text-muted-foreground"}`}
          onClick={() => onChange(index)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
