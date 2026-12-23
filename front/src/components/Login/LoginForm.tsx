import { FormEvent, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useMessage } from "@/contexts/MessageContext";

type LoginFormProps = {
  /** Registration form instead of the login form */
  isRegister?: boolean;
};

/** Same rules as LoginDto / RegisterDto in the API */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

const FIELD_CLASSES =
  "mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white sm:text-sm";

/**
 * Login (WF-02) and registration (WF-03) form.
 * Data is checked in the browser with the same rules as in the API;
 * the API answers 400 for wrong credentials or an e-mail already in use.
 * @param {LoginFormProps} props - form variant
 * @returns {JSX.Element} form
 */
export const LoginForm = ({ isRegister = false }: LoginFormProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);

  const { signIn, register } = useAuth();
  const { language } = useLang();
  const { showError } = useMessage();

  const validationError = (): string | null => {
    if (!EMAIL_PATTERN.test(email.trim())) return language.invalidEmail;
    if (password.length < MIN_PASSWORD) return language.passwordTooShort;
    return null;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const error = validationError();
    if (error) {
      showError(error);
      return;
    }

    setSending(true);
    try {
      const data = { email: email.trim(), password };
      await (isRegister ? register(data) : signIn(data));
    } catch (err) {
      const badRequest = err instanceof Error && err.cause === 400;
      if (!badRequest) showError(language.serverError);
      else
        showError(
          isRegister ? language.userAlreadyExists : language.loginError,
        );
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
      <div className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            {language.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={language.email}
            className={FIELD_CLASSES}
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            {language.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={MIN_PASSWORD}
            maxLength={255}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={language.password}
            className={FIELD_CLASSES}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={sending}
        className="flex w-full justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 dark:focus:ring-offset-gray-800"
      >
        {sending
          ? language.loginLoading
          : isRegister
            ? language.register
            : language.login}
      </button>
    </form>
  );
};
