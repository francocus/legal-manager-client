import { useEffect, useState } from 'react';
import { AuthenticationContext } from './authentication.context';
import { usersApi } from '../api/usersApi';
import { TOKEN_KEY, USER_KEY } from '../consts/storageKeys';
import { mapApiRole } from '../consts/roles';
import { decodeJwtPayload } from './jwt';

// Claim URIs issued by the .NET backend (System.Security.Claims defaults).
const EMAIL_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';
const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const NAME_IDENTIFIER_CLAIM =
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

const buildUserFromClaims = (token, credentials = {}) => {
  const claims = decodeJwtPayload(token) ?? {};
  const email = claims[EMAIL_CLAIM] ?? claims.email ?? credentials.email ?? '';

  return {
    id: claims.sub ?? claims[NAME_IDENTIFIER_CLAIM] ?? null,
    email,
    role: mapApiRole(claims[ROLE_CLAIM] ?? claims.role),
    name: email,
  };
};

const readStoredValue = (key, fallback = null) => {
  try {
    const storedValue = localStorage.getItem(key);

    if (!storedValue) {
      return fallback;
    }

    return JSON.parse(storedValue);
  } catch (_error) {
    return fallback;
  }
};

export const AuthenticationContextProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => readStoredValue(USER_KEY));

  const persistSession = (nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const hydrateUserProfile = async (baseUser) => {
    if (!baseUser?.id) return baseUser;
    try {
      const fullProfile = await usersApi.getById(baseUser.id);
      if (!fullProfile) return baseUser;
      const merged = {
        ...baseUser,
        ...fullProfile,
        role: baseUser.role || fullProfile.role,
      };
      localStorage.setItem(USER_KEY, JSON.stringify(merged));
      setUser(merged);
      return merged;
    } catch {
      return baseUser;
    }
  };

  // Hydrate full user details if an existing session was restored from JWT claims only.
  useEffect(() => {
    if (!token || !user?.id) return;
    const missingDetails = user.name === user.email || (user.phone === undefined && user.address === undefined && user.schedule === undefined);
    if (!missingDetails) return;

    let cancelled = false;
    usersApi
      .getById(user.id)
      .then((fullProfile) => {
        if (cancelled || !fullProfile) return;
        setUser((prev) => {
          if (!prev) return prev;
          const next = { ...prev, ...fullProfile, role: prev.role || fullProfile.role };
          localStorage.setItem(USER_KEY, JSON.stringify(next));
          return next;
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [token, user?.id, user?.name, user?.email, user?.phone, user?.address, user?.schedule]);

  const handleUserLogin = async (credentials) => {
    const { token: nextToken } = await usersApi.login(credentials);
    const baseUser = buildUserFromClaims(nextToken, credentials);
    persistSession(nextToken, baseUser);
    const hydrated = await hydrateUserProfile(baseUser);
    return { token: nextToken, user: hydrated };
  };

  const handleUserRegister = async (form) => {
    await usersApi.register(form);

    return handleUserLogin({
      email: form.email,
      password: form.password,
    });
  };

  const handleUserLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  const updateUserSession = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  };

  const contextValue = {
    token,
    user,
    isAuthenticated: Boolean(token),
    handleUserLogin,
    handleUserRegister,
    handleUserLogout,
    updateUserSession,
  };

  return <AuthenticationContext value={contextValue}>{children}</AuthenticationContext>;
};
