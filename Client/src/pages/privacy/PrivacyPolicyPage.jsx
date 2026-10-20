import { Link, Stack, Typography } from '@mui/material';
import { PageMeta } from '../../components/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

const externalLink = { target: '_blank', rel: 'noopener noreferrer' };

export function PrivacyPolicyPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="article" sx={styles.root}>
      <PageMeta
        title="Privacy Policy"
        description="Tower has no accounts, cookies, analytics or ads. Here's what happens to your information when you use it."
      />
      <Typography variant="h1">Privacy Policy</Typography>
      <Typography variant="body2" sx={styles.updated}>Last updated October 19, 2026</Typography>
      <Typography sx={styles.paragraph}>
        Tower is a fan-made database for Arkheron. This policy explains what happens to your
        information when you use the site. In short, Tower doesn't collect anything about you.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>What we collect</Typography>
      <Typography sx={styles.paragraph}>
        Nothing you give us. Tower has no accounts, sign-ups or forms. It doesn't use cookies,
        analytics, advertising or any other tracking, and it doesn't store anything about you in
        your browser.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Server logs</Typography>
      <Typography sx={styles.paragraph}>
        To send you a page, the server that hosts Tower has to see some details of the request:
        your IP address, your browser's name and version, and the address of the page. Tower is
        hosted on Railway, which may keep these details in its logs for a limited time. We use them
        only to keep the site running and to protect it from abuse, and we never sell them or share
        them with anyone else. How Railway handles them is covered
        by <Link href="https://railway.com/legal/privacy" {...externalLink}>Railway's privacy policy</Link>.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Other services</Typography>
      <Typography sx={styles.paragraph}>
        Tower serves its own fonts, images and videos, so your browser doesn't contact any other
        service while you use it. The game data comes from the Arkheron API, but Tower's server
        fetches it, not your browser. Sites we link to, such as the official Arkheron site, have
        their own privacy policies.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Changes to this policy</Typography>
      <Typography sx={styles.paragraph}>
        If Tower starts collecting anything, such as when accounts are added, we'll update this
        page before it does and change the date at the top.
      </Typography>

      <Typography variant="h2" sx={styles.heading}>Contact</Typography>
      <Typography sx={styles.paragraph}>
        Questions about this policy, or about data we might hold about you, can be asked in
        the <Link href="https://discord.gg/XxHMzADqUE" {...externalLink}>Tower Discord</Link>.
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
  };
}
