interface SelectBoxProps {
  label: string;
  value: string;
  setValue: (value: string) => void;
  options: { label: string; value: string }[];
  width?: string;
}

export default function SelectBox({
  label,
  value,
  setValue,
  options,
  width = 'w-30',
}: SelectBoxProps) {
  return (
    <label className={`inline-block ${width}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:focus-visible:outline-zinc-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
