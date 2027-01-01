"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthErrorCode =
  | "invalid_credentials"
  | "already_registered"
  | "weak_password"
  | "email_not_confirmed"
  | "rate_limited"
  | "invalid_email"
  | "signup_disabled"
  | "network"
  | "unknown";

export type SignInResult = { error: AuthErrorCode | null };
export type SignUpResult = { error: AuthErrorCode | null; needsConfirmation: boolean };

type AuthContextValue = {
  user: User | null;
  displayName: string | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    const message = String((error as { message: unknown }).message).toLowerCase();
    return message.includes("fetch") || message.includes("network");
  }

  return false;
}

type AuthErrorShape = { code?: string; message?: string; name?: string; status?: number };

const authErrorCodes: Record<string, AuthErrorCode> = {
  invalid_credentials: "invalid_credentials",
  invalid_login_credentials: "invalid_credentials",
  email_not_confirmed: "email_not_confirmed",
  weak_password: "weak_password",
  user_already_exists: "already_registered",
  email_exists: "already_registered",
  over_email_send_rate_limit: "rate_limited",
  over_request_rate_limit: "rate_limited",
  email_address_invalid: "invalid_email",
  validation_failed: "invalid_email",
  signup_disabled: "signup_disabled",
  email_provider_disabled: "signup_disabled",
};

function toAuthErrorCode(error: AuthErrorShape): AuthErrorCode {
  if (error.name === "AuthRetryableFetchError" || error.status === 0) {
    return "network";
  }

  if (error.status === 429) {
    return "rate_limited";
  }

  const code = error.code ?? "";
  if (code.length > 0) {
    return authErrorCodes[code] ?? logUnknownAuthError(error);
  }

  const message = error.message ?? "";
  if (/rate limit|too many requests|for security purposes/i.test(message)) {
    return "rate_limited";
  }
  if (/signups? (not allowed|is disabled|are disabled)|logins are disabled/i.test(message)) {
    return "signup_disabled";
  }
  if (/unable to validate email|invalid email|email address .*is invalid/i.test(message)) {
    return "invalid_email";
  }
  if (/invalid login credentials/i.test(message)) {
    return "invalid_credentials";
  }
  if (/email not confirmed/i.test(message)) {
    return "email_not_confirmed";
  }
  if (/already (been )?registered/i.test(message)) {
    return "already_registered";
  }
  if (/password should/i.test(message)) {
    return "weak_password";
  }

  return logUnknownAuthError(error);
}

function logUnknownAuthError(error: AuthErrorShape): "unknown" {
  console.error("[Kerno Auth]", { code: error.code, status: error.status, message: error.message });
  return "unknown";
}

function readDisplayName(user: User | null): string | null {
  if (!user) {
    return null;
  }

  const metadataName = user.user_metadata?.display_name;
  if (typeof metadataName === "string" && metadataName.trim().length > 0) {
    return metadataName.trim();
  }

  const email = user.email;
  if (email && email.includes("@")) {
    return email.split("@")[0];
  }

  return email ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    if (!supabase) {
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setUser(data.session?.user ?? null);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const supabase = getSupabaseBrowserClient();

    async function signIn(email: string, password: string): Promise<SignInResult> {
      if (!supabase) {
        return { error: "unknown" };
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error ? toAuthErrorCode(error) : null };
      } catch (error) {
        return { error: isNetworkError(error) ? "network" : toAuthErrorCode((error ?? {}) as AuthErrorShape) };
      }
    }

    async function signUp(email: string, password: string, displayName: string): Promise<SignUpResult> {
      if (!supabase) {
        return { error: "unknown", needsConfirmation: false };
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName } },
        });

        if (error) {
          return { error: toAuthErrorCode(error), needsConfirmation: false };
        }

        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return { error: "already_registered", needsConfirmation: false };
        }

        return { error: null, needsConfirmation: !data.session };
      } catch (error) {
        return {
          error: isNetworkError(error) ? "network" : toAuthErrorCode((error ?? {}) as AuthErrorShape),
          needsConfirmation: false,
        };
      }
    }

    async function signOut(): Promise<void> {
      if (!supabase) {
        return;
      }

      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {}
    }

    return {
      user,
      displayName: readDisplayName(user),
      loading,
      isConfigured: configured,
      signIn,
      signUp,
      signOut,
    };
  }, [user, loading, configured]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
