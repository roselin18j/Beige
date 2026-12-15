import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { UserAuthApi } from "../../api/userAuth";
import { establishSession } from "../../redux/slices/authSlices";

let clientPromise;
function loadClient() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!clientPromise) {
    clientPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error());
      script.onerror = () => {
        script.remove();
        reject(new Error());
      };
      document.head.appendChild(script);
    }).catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return clientPromise;
}

export default function GoogleSignIn() {
  const button = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const container = button.current;
    let active = true;
    let verifying = false;
    UserAuthApi.googleChallenge().then(async (settings) => {
      if (!active || !settings.enabled) return;
      try {
        const client = await loadClient();
        if (!active) return;
        client.initialize({
          client_id: settings.clientId,
          nonce: settings.nonce,
          callback: async ({ credential }) => {
            if (!active || verifying) return;
            verifying = true;
            try {
              const session = await UserAuthApi.googleLogin(credential, settings.challenge);
              if (!active) return;
              if (!session.token || !session.user) throw new Error("Unable to sign in with Google.");
              dispatch(establishSession(session));
              navigate("/", { replace: true });
            } catch (err) {
              if (active) setError(err.message || "Unable to sign in with Google.");
            } finally {
              verifying = false;
            }
          },
        });
        container.replaceChildren();
        client.renderButton(container, { type: "standard", theme: "outline", size: "large", text: "continue_with" });
      } catch {
        if (active) setError("Google sign-in could not load.");
      }
    }).catch(() => { /* Password sign-in remains available. */ });
    return () => {
      active = false;
      container.replaceChildren();
    };
  }, [dispatch, navigate, refresh]);

  return (
    <div className="space-y-2 text-center">
      <div ref={button} className="flex justify-center empty:hidden" />
      {error && (
        <>
          <p className="text-sm text-red-700" role="alert">{error}</p>
          <button type="button" className="text-sm underline" onClick={() => { setError(""); setRefresh((value) => value + 1); }}>Retry Google sign-in</button>
        </>
      )}
    </div>
  );
}
