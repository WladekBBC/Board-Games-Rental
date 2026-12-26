import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { useGames } from "@/contexts/GamesContext";
import { useLang } from "@/contexts/LanguageContext";
import { useMessage } from "@/contexts/MessageContext";
import { IGame } from "@/interfaces/game";
import { NewGame } from "@/types/gameContext";
import { imageLoader } from "@/lib/utils/imageLoader";
import { validateImageUrl } from "@/lib/utils/imageUrlValidator";
import { CustomFormInput } from "../Helpers/FormInput";

type GameFormProps = {
  /** Game to edit; without it the form adds a new game */
  game?: IGame;
  onClose?: () => void;
};

const EMPTY_GAME: NewGame = {
  title: "",
  description: "",
  imageUrl: "",
  category: "",
  amount: 1,
  quantity: 1,
  ages: "",
  players: "",
  time: "",
};

/** Time without typing after which the image address is checked */
const IMAGE_CHECK_DELAY = 500;

/**
 * Form for adding (WF-04) and editing (WF-05) a game, used by Admin.
 * A new game has all copies available. When editing, the number of
 * available copies can be changed but never above the number of copies -
 * the API checks the same rule.
 * The cover address is checked after the user stops typing.
 * @param {GameFormProps} props - edited game and close handler
 * @returns {JSX.Element} form
 */
export const GameForm = ({ game, onClose }: GameFormProps) => {
  const { addGame, updateGame } = useGames();
  const { language } = useLang();
  const { showError } = useMessage();
  const [data, setData] = useState<NewGame>(game ?? EMPTY_GAME);
  const [imageValid, setImageValid] = useState(true);
  const [sending, setSending] = useState(false);
  const editing = Boolean(game);

  useEffect(() => {
    if (!data.imageUrl) {
      setImageValid(true);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void validateImageUrl(data.imageUrl).then((result) => {
        if (cancelled) return;
        setImageValid(result.isValid);
        if (!result.isValid && result.error) {
          showError(language[result.error as keyof typeof language]);
        }
      });
    }, IMAGE_CHECK_DELAY);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [data.imageUrl, language, showError]);

  /** Returns a change handler for a text field */
  const setField =
    (field: keyof NewGame) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setData((prev) => ({ ...prev, [field]: e.target.value }));

  const setAmount = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const amount = Number(e.target.value);
    setData((prev) => ({
      ...prev,
      amount,
      // a new game: all copies available; an edit: never more than owned
      quantity: editing ? Math.min(prev.quantity, amount) : amount,
    }));
  };

  const stockValid =
    data.amount >= 1 && data.quantity >= 0 && data.quantity <= data.amount;
  const complete =
    data.title.trim() &&
    data.description.trim() &&
    data.category.trim() &&
    data.imageUrl.trim();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    try {
      if (game) {
        await updateGame({ ...data, id: game.id });
        onClose?.();
      } else {
        await addGame({ ...data, quantity: data.amount });
        setData(EMPTY_GAME);
      }
    } catch (err) {
      const status = err instanceof Error ? err.cause : undefined;
      if (status === 409) showError(language.gameExistError);
      else showError(editing ? language.editGameError : language.addGameError);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CustomFormInput
        name="title"
        label={language.gameTitle}
        type="text"
        value={data.title}
        changeHandler={setField("title")}
      />
      <CustomFormInput
        name="description"
        label={language.gameDesc}
        type="textarea"
        lenght={500}
        value={data.description}
        changeHandler={setField("description")}
      />
      <CustomFormInput
        name="imageUrl"
        label={language.gameImageUrl}
        type="url"
        value={data.imageUrl}
        changeHandler={setField("imageUrl")}
      />
      {data.imageUrl && imageValid && (
        <div className="relative mt-2 h-48 w-full">
          <Image
            loader={imageLoader}
            src={data.imageUrl}
            alt={data.title || language.gameImageUrl}
            width={800}
            height={400}
            className="h-full w-full rounded-md object-cover"
            onError={() => {
              setImageValid(false);
              showError(language.invalidImageUrl);
            }}
          />
        </div>
      )}
      {data.imageUrl && !imageValid && (
        <p className="mt-1 text-sm text-red-600">{language.invalidImageUrl}</p>
      )}
      <CustomFormInput
        name="category"
        label={language.gameCategory}
        type="text"
        value={data.category}
        changeHandler={setField("category")}
      />
      <CustomFormInput
        name="amount"
        label={language.gameNumber}
        type="number"
        min={1}
        value={data.amount}
        changeHandler={setAmount}
      />
      {editing && (
        <CustomFormInput
          name="quantity"
          label={language.gameAvailableNumber}
          type="number"
          min={0}
          max={data.amount}
          value={data.quantity}
          changeHandler={(e) =>
            setData((prev) => ({ ...prev, quantity: Number(e.target.value) }))
          }
        />
      )}

      <div className="flex flex-row flex-wrap justify-evenly gap-2">
        <CustomFormInput
          name="ages"
          label={language.gameAges}
          type="text"
          value={data.ages}
          changeHandler={setField("ages")}
          required={false}
        />
        <CustomFormInput
          name="players"
          label={language.gamePlayers}
          type="text"
          value={data.players}
          changeHandler={setField("players")}
          required={false}
        />
        <CustomFormInput
          name="time"
          label={language.gameTime}
          type="text"
          value={data.time}
          changeHandler={setField("time")}
          required={false}
        />
      </div>

      <button
        type="submit"
        disabled={sending || !imageValid || !complete || !stockValid}
        className="flex w-full justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
      >
        {editing ? language.save : language.addGame}
      </button>
    </form>
  );
};
