import React, { createContext, useContext, useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  verifyBeforeUpdateEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser as firebaseDeleteUser,
} from "firebase/auth";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "@/lib/firebase";
import { Users, deleteUserAccount } from "@/lib/firestore";
import { removePushToken } from "@/lib/notifications";

const PENDING_EMAIL_KEY = "idz_pending_email";
const PENDING_EMAIL_EXPIRY = 15 * 60 * 1000;

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  uniqueId?: string;
}

interface UpdateProfileData {
  name?: string;
  email?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  pendingNewEmail: string | null;
  clearPendingEmail: () => void;
  login: (identifier: string, password: string) => Promise<void>;
  signup: (name: string, email: string, phone: string, password: string, sponsorCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  updateProfile: (data: UpdateProfileData) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function storePendingEmail(email: string): Promise<void> {
  try {
    await AsyncStorage.setItem(PENDING_EMAIL_KEY, JSON.stringify({ email, timestamp: Date.now() }));
  } catch {}
}

async function loadPendingEmail(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_EMAIL_KEY);
    if (!raw) return null;
    const { email, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp > PENDING_EMAIL_EXPIRY) {
      await AsyncStorage.removeItem(PENDING_EMAIL_KEY);
      return null;
    }
    return email;
  } catch {
    return null;
  }
}

async function removePendingEmail(): Promise<void> {
  try { await AsyncStorage.removeItem(PENDING_EMAIL_KEY); } catch {}
}

async function syncEmailWithFirestore(uid: string, firebaseEmail: string): Promise<void> {
  try {
    const profile = await Users.getById(uid);
    if (profile && profile.email !== firebaseEmail) {
      await Users.update(uid, { email: firebaseEmail });
    }
  } catch {}
}

function buildUserFromProfile(profile: any): User {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    uniqueId: profile.uniqueId,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [suspendedReason, setSuspendedReason] = useState<string | null>(null);
  const firebaseUidRef = useRef<string | null>(null);
  const profileUnsubRef = useRef<(() => void) | null>(null);
  const isSuspendedRef = useRef(false);
  const pendingEmailChangeRef = useRef(false);
  const [pendingNewEmail, setPendingNewEmail] = useState<string | null>(null);

  useEffect(() => {
    loadPendingEmail().then((email) => {
      if (email) setPendingNewEmail(email);
    });
  }, []);

  function clearPendingEmail() {
    setPendingNewEmail(null);
    removePendingEmail();
  }

  function subscribeToUserProfile(uid: string) {
    if (profileUnsubRef.current) {
      profileUnsubRef.current();
    }
    profileUnsubRef.current = Users.subscribeToProfile(uid, (profile) => {
      if (!profile) return;

      if (profile.suspended) {
        if (!isSuspendedRef.current) {
          const reason = profile.suspendReason || "Account suspended by admin";
          isSuspendedRef.current = true;
          setUser(null);
          setSuspendedReason(reason);
          Alert.alert(
            "Account Suspended",
            `Your account has been suspended.\n\nReason: ${reason}\n\nPlease contact support for assistance.`
          );
        }
      } else {
        if (isSuspendedRef.current) {
          isSuspendedRef.current = false;
          setSuspendedReason(null);
        }
        setUser(buildUserFromProfile(profile));
      }
    });
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }

      if (firebaseUser) {
        firebaseUidRef.current = firebaseUser.uid;

        try {
          const profile = await Users.getById(firebaseUser.uid);
          if (profile) {
            if (!profile.uniqueId) {
              try {
                const newId = await Users.generateUniqueId();
                await Users.update(firebaseUser.uid, { uniqueId: newId });
                profile.uniqueId = newId;
              } catch (e) {
                console.warn("Failed to assign DE ID:", e);
              }
            }
            if (firebaseUser.email && profile.email !== firebaseUser.email) {
              await syncEmailWithFirestore(firebaseUser.uid, firebaseUser.email);
              profile.email = firebaseUser.email;
            }
            if (profile.suspended) {
              setUser(null);
              isSuspendedRef.current = true;
              setSuspendedReason(profile.suspendReason || "Account suspended by admin");
              subscribeToUserProfile(firebaseUser.uid);
              setIsLoading(false);
              return;
            }
            isSuspendedRef.current = false;
            setSuspendedReason(null);
            setUser(buildUserFromProfile(profile));
            subscribeToUserProfile(firebaseUser.uid);
          } else {
            await auth.signOut();
            setUser(null);
            setIsLoading(false);
            return;
          }
        } catch {
          await auth.signOut();
          setUser(null);
          setIsLoading(false);
          return;
        }
      } else {
        const wasLoggedIn = !!firebaseUidRef.current;
        const hadPendingEmailChange = pendingEmailChangeRef.current;
        firebaseUidRef.current = null;
        pendingEmailChangeRef.current = false;
        setUser(null);
        setSuspendedReason(null);

        if (wasLoggedIn && hadPendingEmailChange) {
          setTimeout(() => {
            Alert.alert(
              "Email Updated",
              "Your email has been updated successfully. Please login with your new email.",
              [{ text: "OK" }]
            );
          }, 500);
        }
      }
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }
    };
  }, []);

  async function login(identifier: string, password: string) {
    const trimmed = identifier.toLowerCase().trim();
    let emailToUse = trimmed;

    if (!trimmed.includes("@")) {
      try {
        const profileByPhone = await Users.getByPhone(trimmed);
        if (!profileByPhone) {
          throw new Error("No account found with this phone number");
        }
        emailToUse = profileByPhone.email;
      } catch (err: any) {
        if (err.message === "No account found with this phone number") throw err;
        throw new Error("Unable to look up phone number. Please try with your email instead.");
      }
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, emailToUse, password);
      try {
        const profile = await Users.getById(cred.user.uid);
        if (profile) {
          if (!profile.uniqueId) {
            try {
              const newId = await Users.generateUniqueId();
              await Users.update(cred.user.uid, { uniqueId: newId });
              profile.uniqueId = newId;
            } catch (e) {
              console.warn("Failed to assign DE ID on login:", e);
            }
          }
          if (cred.user.email && profile.email !== cred.user.email) {
            await syncEmailWithFirestore(cred.user.uid, cred.user.email);
            profile.email = cred.user.email;
          }
          if (profile.suspended) {
            const reason = profile.suspendReason || "Account suspended by admin";
            throw new Error(`Your account has been suspended.\n\nReason: ${reason}\n\nPlease contact support for assistance.`);
          }
          setUser(buildUserFromProfile(profile));
          clearPendingEmail();
        } else {
          await auth.signOut();
          throw new Error("Account not found. Please contact support.");
        }
      } catch (profileErr: any) {
        if (profileErr.message?.includes("suspended") || profileErr.message?.includes("not found")) {
          throw profileErr;
        }
        await auth.signOut();
        throw new Error("Account not found. Please contact support.");
      }
    } catch (err: any) {
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        throw new Error("Invalid email/phone or password");
      }
      if (err.code === "auth/too-many-requests") {
        throw new Error("Too many login attempts. Please wait a few minutes and try again.");
      }
      if (err.code === "auth/network-request-failed") {
        throw new Error("No internet connection. Please check your network and try again.");
      }
      throw new Error("Login failed. Please try again.");
    }
  }

  async function signup(name: string, email: string, phone: string, password: string, sponsorCode?: string) {
    const emailLower = email.toLowerCase().trim();

    const phoneClean = phone ? phone.replace(/\D/g, "") : "";
    if (phoneClean) {
      const existingPhone = await Users.getByPhone(phoneClean);
      if (existingPhone) {
        throw new Error("This phone number is already registered with another account.");
      }
    }

    let sponsorUniqueId: string | undefined;
    if (sponsorCode && sponsorCode.trim()) {
      const sponsor = await Users.getByUniqueId(sponsorCode.trim());
      if (!sponsor) {
        throw new Error("Invalid DE ID. Please check and try again.");
      }
      sponsorUniqueId = sponsor.uniqueId;
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, emailLower, password);

      let uniqueId = "";
      try {
        uniqueId = await Users.generateUniqueId();
      } catch (e) {
        console.warn("Failed to generate uniqueId:", e);
      }

      try {
        await Users.save(cred.user.uid, {
          name,
          email: emailLower,
          phone: phoneClean || "",
          createdAt: new Date().toISOString(),
          referredBy: sponsorUniqueId || "",
          uniqueId,
          walletCoins: 0,
        });

      } catch (saveErr) {
        console.warn("Failed to save profile to Firestore:", saveErr);
      }
      setUser({ id: cred.user.uid, name, email: emailLower, phone: phone || "", uniqueId });
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        throw new Error("Email already in use");
      }
      if (err.code === "auth/weak-password") {
        throw new Error("Password should be at least 6 characters");
      }
      if (err.code === "auth/too-many-requests") {
        throw new Error("Too many attempts. Please wait a few minutes and try again.");
      }
      if (err.code === "auth/network-request-failed") {
        throw new Error("No internet connection. Please check your network and try again.");
      }
      throw new Error("Failed to create account. Please try again.");
    }
  }

  async function updateProfileFn(data: UpdateProfileData) {
    if (!user) throw new Error("Not logged in");

    let firebaseUser = auth.currentUser;
    const needsAuth = !!(data.email || data.newPassword);

    if (!firebaseUser && data.currentPassword) {
      try {
        const cred = await signInWithEmailAndPassword(auth, user.email, data.currentPassword);
        firebaseUser = cred.user;
      } catch {
        throw new Error("Current password is incorrect");
      }
    }

    if (needsAuth && !firebaseUser) {
      throw new Error("Please enter your current password to change email or password");
    }

    if (firebaseUser && data.currentPassword) {
      const credential = EmailAuthProvider.credential(firebaseUser.email!, data.currentPassword);
      try {
        await reauthenticateWithCredential(firebaseUser, credential);
      } catch {
        throw new Error("Current password is incorrect");
      }
    }

    if (firebaseUser && data.email && data.email.toLowerCase().trim() !== firebaseUser.email) {
      const newEmail = data.email.toLowerCase().trim();
      pendingEmailChangeRef.current = true;
      await storePendingEmail(newEmail);
      setPendingNewEmail(newEmail);
      await verifyBeforeUpdateEmail(firebaseUser, newEmail);
      throw { code: "email-verification-sent", message: "A verification link has been sent to your new email. Please verify it to complete the change." };
    }

    if (firebaseUser && data.newPassword) {
      await updatePassword(firebaseUser, data.newPassword);
    }

    const updates: Record<string, string> = {};
    if (data.name && data.name.trim()) updates.name = data.name.trim();
    if (data.email && data.email.trim()) updates.email = data.email.toLowerCase().trim();
    if (data.phone !== undefined) updates.phone = data.phone;

    if (Object.keys(updates).length > 0) {
      const updated = await Users.update(user.id, updates);
      if (updated) {
        setUser(buildUserFromProfile(updated));
      }
    }
  }

  async function logout() {
    await removePushToken();
    await signOut(auth);
    setUser(null);
  }

  async function deleteAccount(password: string) {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser || !firebaseUser.email || !user) {
      throw new Error("Not logged in");
    }
    const credential = EmailAuthProvider.credential(firebaseUser.email, password);
    await reauthenticateWithCredential(firebaseUser, credential);
    try { await removePushToken(); } catch {}
    await deleteUserAccount(user.id);
    await firebaseDeleteUser(firebaseUser);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      pendingNewEmail,
      clearPendingEmail,
      login,
      signup,
      logout,
      deleteAccount,
      updateProfile: updateProfileFn,
    }),
    [user, isLoading, pendingNewEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
