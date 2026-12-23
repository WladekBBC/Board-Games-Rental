import { ChangeEvent, FocusEvent, KeyboardEvent } from "react";

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

type CustomFormInputProps = {
  name?: string;
  label?: string;
  value: string | number | undefined;
  /** HTML input type or "textarea" */
  type: string;
  /** Maximum number of characters (default 255) */
  lenght?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  autoComplete?: string;
  className?: string;
  required?: boolean;
  changeHandler: (e: ChangeEvent<FieldElement>) => void;
  blurHandler?: (e: FocusEvent<FieldElement>) => void;
  focusHandler?: (e: FocusEvent<FieldElement>) => void;
  keyDownHandler?: (e: KeyboardEvent<FieldElement>) => void;
  /** Extra ARIA attributes, e.g. for the autocomplete combobox */
  aria?: Record<`aria-${string}`, string | boolean | undefined> & {
    role?: string;
  };
};

const FIELD_CLASSES =
  "mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white px-4 py-2";

/**
 * Labelled text field used by all forms of the application
 * @param {CustomFormInputProps} props - field properties
 * @returns {JSX.Element} label with an input or a textarea
 */
export const CustomFormInput = ({
  name,
  label,
  value,
  type,
  lenght = 255,
  min,
  max,
  placeholder,
  autoComplete = "off",
  className,
  required = true,
  changeHandler,
  blurHandler,
  focusHandler,
  keyDownHandler,
  aria,
}: CustomFormInputProps) => {
  const common = {
    id: name,
    name,
    value,
    placeholder,
    required,
    maxLength: lenght,
    className: FIELD_CLASSES,
    onChange: changeHandler,
    onBlur: blurHandler,
    onFocus: focusHandler,
    onKeyDown: keyDownHandler,
    ...aria,
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          {label}
        </label>
      )}
      {type === "textarea" ? (
        <textarea rows={3} {...common} />
      ) : (
        <input
          type={type}
          min={min}
          max={max}
          autoComplete={autoComplete}
          {...common}
        />
      )}
    </div>
  );
};
