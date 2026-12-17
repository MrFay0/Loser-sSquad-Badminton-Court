export interface FacebookAuthResponse {
  accessToken: string;
  expiresIn?: number;
  signedRequest?: string;
  userID: string;
}

export interface FacebookLoginStatusResponse {
  status: 'connected' | 'not_authorized' | 'unknown';
  authResponse?: FacebookAuthResponse;
}

interface FacebookSdkInstance {
  init: (params: {
    appId: string;
    cookie?: boolean;
    xfbml?: boolean;
    version: string;
  }) => void;
  AppEvents?: {
    logPageView?: () => void;
  };
  getLoginStatus: (callback: (response: FacebookLoginStatusResponse) => void) => void;
  login: (
    callback: (response: FacebookLoginStatusResponse) => void,
    options?: { scope?: string; return_scopes?: boolean }
  ) => void;
  logout: (callback?: () => void) => void;
}

declare global {
  interface Window {
    fbAsyncInit?: () => void;
    FB?: FacebookSdkInstance;
  }
}

let sdkLoadPromise: Promise<FacebookSdkInstance> | null = null;
let initializedAppId: string | null = null;

export function initFacebookSdk(appId: string, version = 'v21.0'): Promise<FacebookSdkInstance> {
  const cleanAppId = appId.trim();
  if (!cleanAppId) {
    return Promise.reject(new Error('Facebook App ID is not configured.'));
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Facebook SDK requires a browser environment.'));
  }

  if (window.FB && initializedAppId === cleanAppId) {
    return Promise.resolve(window.FB);
  }

  if (sdkLoadPromise && initializedAppId === cleanAppId) {
    return sdkLoadPromise;
  }

  initializedAppId = cleanAppId;
  sdkLoadPromise = new Promise<FacebookSdkInstance>((resolve, reject) => {
    const finishInit = () => {
      if (!window.FB) {
        reject(new Error('Facebook SDK loaded without global FB object.'));
        return;
      }
      window.FB.init({
        appId: cleanAppId,
        cookie: true,
        xfbml: true,
        version,
      });
      window.FB.AppEvents?.logPageView?.();
      resolve(window.FB);
    };

    if (window.FB) {
      finishInit();
      return;
    }

    window.fbAsyncInit = finishInit;

    const existing = document.getElementById('facebook-jssdk') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('error', () => {
        sdkLoadPromise = null;
        reject(new Error('Failed to load Facebook JS SDK.'));
      });
      return;
    }

    const js = document.createElement('script');
    js.id = 'facebook-jssdk';
    js.async = true;
    js.defer = true;
    js.src = 'https://connect.facebook.net/en_US/sdk.js';
    js.onerror = () => {
      sdkLoadPromise = null;
      reject(new Error('Unable to load connect.facebook.net SDK. Check network or ad blocker.'));
    };

    const fjs = document.getElementsByTagName('script')[0];
    if (fjs?.parentNode) {
      fjs.parentNode.insertBefore(js, fjs);
    } else {
      document.head.appendChild(js);
    }
  });

  return sdkLoadPromise;
}

export async function checkFacebookLoginState(appId: string): Promise<FacebookLoginStatusResponse> {
  const fb = await initFacebookSdk(appId);
  return new Promise<FacebookLoginStatusResponse>((resolve) => {
    fb.getLoginStatus((response) => resolve(response));
  });
}

export async function loginWithFacebookSdk(appId: string): Promise<FacebookAuthResponse> {
  const fb = await initFacebookSdk(appId);

  const statusResp = await new Promise<FacebookLoginStatusResponse>((resolve) => {
    fb.getLoginStatus((response) => resolve(response));
  });

  if (statusResp.status === 'connected' && statusResp.authResponse?.accessToken) {
    return statusResp.authResponse;
  }

  return new Promise<FacebookAuthResponse>((resolve, reject) => {
    fb.login(
      (loginResp) => {
        if (loginResp.status === 'connected' && loginResp.authResponse?.accessToken) {
          resolve(loginResp.authResponse);
        } else {
          reject(new Error('Facebook login was cancelled or did not grant permission.'));
        }
      },
      { scope: 'public_profile,email' }
    );
  });
}
