const APP_QUERY_PARAM = 'app';
const APP_STORAGE_KEY = 'semicolons-app-id';

const getSessionAppId = () => {
  try {
    return window.sessionStorage.getItem(APP_STORAGE_KEY) || '';
  } catch (error) {
    return '';
  }
};

const setSessionAppId = appId => {
  try {
    window.sessionStorage.setItem(APP_STORAGE_KEY, appId);
  } catch (error) {
    // Session storage can be blocked; URL-based routing still works.
  }
};

export const syncPortalAppParam = () => {
  if (typeof window === 'undefined') return '';

  const currentUrl = new URL(window.location.href);
  const appId = currentUrl.searchParams.get(APP_QUERY_PARAM);

  if (appId) {
    setSessionAppId(appId);
    return appId;
  }

  const storedAppId = getSessionAppId();
  if (storedAppId) {
    currentUrl.searchParams.set(APP_QUERY_PARAM, storedAppId);
    window.history.replaceState(
      window.history.state,
      '',
      `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
    );
  }

  return storedAppId;
};

export const withPortalAppParam = path => {
  if (typeof window === 'undefined') return path;

  const appId = syncPortalAppParam();
  if (!appId) return path;

  const url = new URL(path, window.location.origin);
  if (!url.searchParams.has(APP_QUERY_PARAM)) {
    url.searchParams.set(APP_QUERY_PARAM, appId);
  }

  return `${url.pathname}${url.search}${url.hash}`;
};
