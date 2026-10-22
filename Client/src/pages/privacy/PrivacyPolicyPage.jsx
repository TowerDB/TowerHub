import { Box, Link, Stack, Typography } from '@mui/material';
import { PageMeta } from '../../components/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

const externalLink = { target: '_blank', rel: 'noopener noreferrer' };
const discordUrl = 'https://discord.gg/XxHMzADqUE';

export function PrivacyPolicyPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="article" sx={styles.root}>
      <PageMeta
        title="Privacy Policy"
        description="TowerHub has no analytics, ads or tracking. Here's what it keeps when you sign in with Steam, and what happens to your information when you use it."
      />
      <Typography variant="h1">Privacy Policy</Typography>
      <Typography variant="body2" sx={styles.updated}>Last updated October 20, 2026</Typography>
      <Typography sx={styles.paragraph}>
        TowerHub is a fan-made database for Arkheron. This policy explains what happens to your
        information when you use the site. In short, you can browse TowerHub without it collecting
        anything about you. If you sign in with Steam, it keeps a few details so it knows who you
        are, along with any guides you write.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>What we collect</Typography>
      <Typography sx={styles.paragraph}>
        Nothing, unless you sign in. You don't need an account to browse TowerHub, and the site
        doesn't use analytics, advertising or any other tracking.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Signing in with Steam</Typography>
      <Typography sx={styles.paragraph}>
        TowerHub has no passwords. To sign in, TowerHub sends you to Steam's own sign-in page, and
        Steam tells us your Steam ID. Your Steam password never reaches us. TowerHub's server then
        asks Steam for your public profile and keeps only the address of your avatar. How Valve
        handles your information on Steam is covered
        by <Link href="https://store.steampowered.com/privacy_agreement/" {...externalLink}>Valve's privacy policy</Link>.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Your account</Typography>
      <Typography sx={styles.paragraph}>
        The first time you sign in, TowerHub creates an account that stores:
      </Typography>
      <Box component="ul" sx={styles.list}>
        <Typography component="li" sx={styles.paragraph}>
          your Steam ID, to recognize you when you sign in again
        </Typography>
        <Typography component="li" sx={styles.paragraph}>
          the username you choose after your first sign-in. It can't be changed once it's set.
        </Typography>
        <Typography component="li" sx={styles.paragraph}>
          the address of your Steam avatar, updated each time you sign in
        </Typography>
        <Typography component="li" sx={styles.paragraph}>
          your role on the site, and whether your account is banned
        </Typography>
      </Box>
      <Typography sx={styles.paragraph}>
        We keep your account until it's deleted. Your username is public once you publish a guide,
        because it's shown as the guide's author. The rest of your account isn't shown to other
        visitors. Before your avatar appears anywhere public, such as on a profile page, we'll
        update this policy.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Guides</Typography>
      <Typography sx={styles.paragraph}>
        Creators can write guides on TowerHub. For each guide, TowerHub stores its title, summary
        and text, the eternal it's about, who wrote it, and when it was published and last edited.
        A published guide is public: anyone can read it, with its author's username, and search
        engines can list it.
      </Typography>
      <Typography sx={styles.paragraph}>
        A guide's author can edit or delete it at any time, and TowerHub's admins can edit or delete
        any guide. A guide is kept until it's deleted, or until its author's account is deleted.
        Guides can link to other sites and show images hosted on them, as described
        under <Link href="#other-services">Other services</Link>.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Cookies</Typography>
      <Typography sx={styles.paragraph}>
        TowerHub uses cookies only to sign you in. While Steam confirms who you are, a temporary
        cookie protects the sign-in from forgery. It's removed once you're back, or after 15
        minutes if you don't finish. After that, one cookie keeps you signed in. It holds an
        encrypted reference to your account, and it expires when you sign out, or at most 14 days
        after your last visit. Neither cookie is used for analytics or advertising, and TowerHub
        doesn't store anything else in your browser.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Deleting your account</Typography>
      <Typography sx={styles.paragraph}>
        To delete your account and everything TowerHub stores with it, including any guides you've
        written, ask in
        the <Link href={discordUrl} {...externalLink}>TowerHub Discord</Link>. Once we've checked
        that the Steam account is yours, we'll delete it. Signing out only removes the cookie from
        your browser. It doesn't delete your account.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Server logs</Typography>
      <Typography sx={styles.paragraph}>
        To send you a page, the server that hosts TowerHub has to see some details of the request:
        your IP address, your browser's name and version, and the address of the page. TowerHub is
        hosted on Railway, which may keep these details in its logs for a limited time. We use them
        only to keep the site running and to protect it from abuse, and we never sell them or share
        them with anyone else. How Railway handles them is covered
        by <Link href="https://railway.com/legal/privacy" {...externalLink}>Railway's privacy policy</Link>.
      </Typography>

      <Typography variant="h2" id="other-services" sx={styles.heading}>Other services</Typography>
      <Typography sx={styles.paragraph}>
        TowerHub serves its own fonts, images and videos, with two exceptions. While you're signed
        in, your browser loads your avatar from Steam's image servers. And a guide can show images
        hosted on other sites, chosen by its author, which your browser loads from those sites when
        you read it. Each of those sites sees your IP address and browser details, as any site you
        visit does, and handles them under its own privacy policy. TowerHub asks your browser not
        to tell them which page you're on.
      </Typography>
      <Typography sx={styles.paragraph}>
        The game data comes from the Arkheron API, but TowerHub's server fetches it, not your
        browser. Sites we link to, such as the official Arkheron site, have their own privacy
        policies.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Changes to this policy</Typography>
      <Typography sx={styles.paragraph}>
        If TowerHub starts collecting anything new, such as builds or comments you post, we'll
        update this page before it does and change the date at the top.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Contact</Typography>
      <Typography sx={styles.paragraph}>
        Questions about this policy, or about data we hold about you, can be asked in
        the <Link href={discordUrl} {...externalLink}>TowerHub Discord</Link>.
      </Typography>
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      maxWidth: theme.tokens.layout.readingWidth,
      gap: 2,
    },
    updated: {
      color: theme.palette.text.secondary,
    },
    heading: {
      mt: 2,
    },
    paragraph: {
      color: theme.palette.text.secondary,
    },
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      m: 0,
      pl: 3,
    },
  };
}
