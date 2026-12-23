import { ChangeEvent } from "react";

type CustomFormSelectProps = {
  value: string;
  /** v - value sent to the API, k - label shown to the user */
  options: { v: string; k: string }[];
  changeHandler: (e: ChangeEvent<HTMLSelectElement>) => void;
  name?: string;
  label?: string;
};

/**
 * Drop-down list with the look of the other form fields
 * (used e.g. to change the role in the administrator panel)
 * @param {CustomFormSelectProps} props - value, options and change handler
 * @returns {JSX.Element} select field
 */
export const CustomFormSelect = ({
  value,
  options,
  changeHandler,
  name,
  label,
}: CustomFormSelectProps) => (
  <select
    name={name}
    aria-label={label}
    value={value}
    onChange={changeHandler}
    className="mt-1 block w-full rounded-md border-gray-300 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
  >
    {options.map((option) => (
      <option key={option.v} value={option.v}>
        {option.k}
      </option>
    ))}
  </select>
);
