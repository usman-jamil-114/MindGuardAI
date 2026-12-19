# 11. Log out

1. **(browser)** File 45 `components/shell/logout-button.tsx`, function `LogoutButton`.
2. **(browser)** File 11 `authClient.signOut()` → File 13 route → File 10: the session row is deleted and the cookie is cleared.
3. **(browser)** The page goes to `/login` and refreshes. Any protected page now redirects to `/login` (flow [10](10-page-guard.md)).
