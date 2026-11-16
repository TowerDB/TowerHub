const cookieName = 'towerhub.signedin';

// The server sets this cookie at sign-in. Without it nobody is signed in, so the current user
// isn't requested, which would only answer 401. It's a hint: the server still decides.
export function hasSignedInHint() {
  return document.cookie.split('; ').some((cookie) => cookie.startsWith(`${cookieName}=`));
}

export function clearSignedInHint() {
  document.cookie = `${cookieName}=; path=/; max-age=0`;
}
