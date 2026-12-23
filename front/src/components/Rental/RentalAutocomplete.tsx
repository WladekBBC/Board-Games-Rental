import { KeyboardEvent, useMemo, useRef, useState } from "react";
import { IGame } from "@/interfaces/game";
import { useLang } from "@/contexts/LanguageContext";
import { CustomFormInput } from "../Helpers/FormInput";

type RentalAutocompleteProps = {
  games: IGame[];
  label: string;
  placeholder?: string;
  /** Game selected at the start, e.g. when the form opens from a game card */
  value?: IGame;
  /** Called with the chosen game, or undefined when the text no longer matches */
  changeHandler: (game: IGame | undefined) => void;
};

const LIST_ID = "rental-game-options";

/**
 * Game picker of the rental form (WF-07).
 * Filters the catalogue while typing, shows the number of available copies
 * and can be used with the keyboard (arrows, Enter, Escape).
 * Games without available copies are shown but cannot be chosen.
 * @param {RentalAutocompleteProps} props - picker properties
 * @returns {JSX.Element} text field with a list of matching games
 */
export const RentalAutocomplete = ({
  games,
  label,
  placeholder,
  value,
  changeHandler,
}: RentalAutocompleteProps) => {
  const { language } = useLang();
  const [text, setText] = useState(value?.title ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  const matches = useMemo(() => {
    const term = text.trim().toLowerCase();
    return games.filter((g) => g.title.toLowerCase().includes(term));
  }, [games, text]);

  const selected = games.find((g) => g.title === text);

  const availability = (game: IGame) =>
    game.quantity > 0
      ? `(${language.gameAvailable}: ${game.quantity} ${language.piece})`
      : language.gameUnavailable;

  const choose = (game: IGame) => {
    if (game.quantity <= 0) return;
    setText(game.title);
    setOpen(false);
    setActive(-1);
    changeHandler(game);
  };

  const handleChange = (newText: string) => {
    setText(newText);
    setOpen(true);
    setActive(-1);
    changeHandler(undefined);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!open && e.key === "ArrowDown") {
      setOpen(true);
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(i + 1, matches.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        if (open && matches[active]) {
          e.preventDefault();
          choose(matches[active]);
        }
        break;
      case "Escape":
        setOpen(false);
        break;
    }
  };

  return (
    <div className="relative">
      <CustomFormInput
        type="text"
        name="gameId"
        label={label}
        placeholder={placeholder}
        value={text}
        changeHandler={(e) => handleChange(e.target.value)}
        focusHandler={() => setOpen(true)}
        blurHandler={() => {
          closeTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        keyDownHandler={handleKeyDown}
        aria={{
          role: "combobox",
          "aria-expanded": open,
          "aria-controls": LIST_ID,
          "aria-autocomplete": "list",
          "aria-activedescendant":
            active >= 0 ? `${LIST_ID}-${active}` : undefined,
        }}
      />

      <ul
        id={LIST_ID}
        role="listbox"
        className={`absolute z-10 mt-2 w-full overflow-y-auto rounded-md border-gray-300 bg-white shadow-sm transition-all duration-100 ease-in-out dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
          open && matches.length > 0 ? "max-h-52" : "invisible max-h-0"
        }`}
      >
        {matches.map((game, i) => {
          const available = game.quantity > 0;
          return (
            <li
              key={game.id}
              id={`${LIST_ID}-${i}`}
              role="option"
              aria-selected={i === active}
              aria-disabled={!available}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(game)}
              className={`p-3 ${
                available
                  ? "cursor-pointer hover:bg-blue-600 hover:text-white"
                  : "cursor-not-allowed text-gray-400"
              } ${i === active ? "bg-blue-600 text-white" : ""}`}
            >
              {game.title} {availability(game)}
            </li>
          );
        })}
      </ul>

      {selected && (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {availability(selected)}
        </p>
      )}
    </div>
  );
};
