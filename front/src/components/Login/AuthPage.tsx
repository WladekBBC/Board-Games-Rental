"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useLoading } from "@/contexts/LoadingContext";
import { Spinner } from "../Messages/Spinner";
import { LoginForm } from "./LoginForm";

type AuthPageProps = {
  mode: "login" | "register";
};

/**
 * Common layout of the login and registration pages.
 * A user who is already logged in is sent to the home page
 * (the middleware does the same for a direct entry).
 * @param {AuthPageProps} props - page variant
 * @returns {JSX.Element} page
 */
export const AuthPage = ({ mode }: AuthPageProps) => {
  const { JWT } = useAuth();
  const { loading } = useLoading();
  const { language } = useLang();
  const router = useRouter();
  const isRegister = mode === "register";

  useEffect(() => {
    if (JWT && !loading) router.push("/");
  }, [JWT, loading, router]);

  if (loading || JWT) return <Spinner />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-8 shadow-lg dark:bg-gray-800">
        <h1 className="text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          {isRegister ? language.register : language.LoginToService}
        </h1>

        <LoginForm isRegister={isRegister} />

        <Link
          href={isRegister ? "/login" : "/register"}
          className="inline-block text-blue-500 hover:text-blue-700"
        >
          {isRegister ? language.login : language.register}
        </Link>
      </div>
    </div>
  );
};
