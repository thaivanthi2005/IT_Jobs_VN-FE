export const FormField = ({
  id,
  label,
  defaultValue,
  error,
  required,
  placeholder,
  type = "text",
  readOnly = false,
  hint,
  children,
}: {
  id: string;
  label: string;
  defaultValue?: string | number;
  error?: string;
  required?: boolean;
  placeholder?: string;
  type?: string;
  /** Khoá field lại: dùng cho trường mà server không cho phép sửa (vd: email). */
  readOnly?: boolean;
  /** Ghi chú nhỏ dưới field, giải thích lý do không sửa được. */
  hint?: string;
  children?: React.ReactNode;
}) => (
  <div>
    <label htmlFor={id} className="field-label">
      {label} {required && <span className="text-danger-500">*</span>}
    </label>
    {children ?? (
      <input
        type={type}
        id={id}
        name={id}
        defaultValue={defaultValue}
        placeholder={placeholder}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`field h-11 ${error ? "border-danger-500" : ""} ${
          readOnly ? "cursor-not-allowed bg-ink-50 text-ink-500 dark:bg-ink-800 dark:text-ink-400" : ""
        }`}
      />
    )}
    {hint && <p className="mt-1.5 text-[11.5px] text-ink-400">{hint}</p>}
    {error && (
      <p id={`${id}-error`} className="mt-1.5 text-[12px] font-medium text-danger-600">
        {error}
      </p>
    )}
  </div>
);
