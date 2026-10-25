import { Link, Stack, Typography } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

const lastUpdated = 'October 24, 2026';

const sections = [
  {
    title: 'Overview',
    paragraphs: [
      'TowerHub (towerhub.io) is a fan-made database and community hub for Arkheron. It is not made by, or affiliated with, Arkheron. This policy explains what we collect, why, and the choices you have. Browsing the site needs no account, and we collect very little from visitors who are not signed in.',
    ],
  },
  {
    title: 'Information we collect',
    paragraphs: ['If you sign in with Steam, we store:'],
    items: [
      'Your SteamID64, which is how we recognize you when you return.',
      'Your Steam profile picture address, read from your public Steam profile.',
      'The username you choose on TowerHub. It is public and cannot be changed once set.',
      'Your role on the site and whether your account is banned.',
    ],
    after: [
      'We never see your Steam password. Sign-in happens on Steam\'s own page, and Steam only tells us who you are.',
      'If you publish content, we store it with your account: guides, builds, and their text. Anything you publish appears publicly under your username, along with when you wrote it.',
    ],
  },
  {
    title: 'Information collected automatically',
    paragraphs: [
      'Like any website, our server and hosting provider receive your IP address and basic request details (such as the page requested and your browser type) when you visit. We use this to deliver the site, keep it secure, and limit abuse. For visitors who are not signed in, your IP address is used in memory to limit how fast writes can be made, and it is not stored with your account.',
      'We do not use advertising or analytics trackers.',
    ],
  },
  {
    title: 'Cookies',
    paragraphs: [
      'We use a single cookie, towerhub.auth, to keep you signed in. It holds an encrypted reference to your account and expires after 14 days of inactivity. Without signing in, we set no cookies of our own. Signing out, or clearing your cookies, removes it.',
      'The cookie is not used for tracking or advertising. Because of how we deploy updates, you may also be signed out after the site is updated.',
    ],
  },
  {
    title: 'How we use information',
    items: [
      'To sign you in and show your username and picture.',
      'To publish the guides and builds you write.',
      'To enforce our rules, including banning accounts and limiting abuse.',
      'To run and improve the site.',
    ],
    after: ['We do not sell your information or use it for advertising.'],
  },
  {
    title: 'Third parties',
    paragraphs: [
      'Steam (Valve) handles sign-in, and your profile picture loads from Steam\'s servers, which see your IP address when it does. We also read public game data and news from Arkheron to keep the database current.',
      'Guides and builds can embed images from other websites. When you view them, that website receives your IP address. We ask your browser not to tell it which TowerHub page you were on.',
      'The site is hosted on Railway, which processes requests on our behalf.',
      'We do not share your information with anyone else, except where the law requires it.',
    ],
  },
  {
    title: 'Retention and deletion',
    paragraphs: [
      'We keep your account and content for as long as your account exists. If you ask us to delete your account, we delete it together with the guides and builds you wrote. Content you have published may remain in backups or caches for a short time afterward.',
    ],
  },
  {
    title: 'Your choices',
    paragraphs: [
      'You can ask what we hold about you, ask for it to be corrected, or ask for your account and content to be deleted. Contact us using the details below.',
    ],
  },
  {
    title: 'Children',
    paragraphs: [
      'TowerHub is not directed at children under 13, and we do not knowingly collect information from them. If you believe a child has given us information, contact us and we will remove it.',
    ],
  },
  {
    title: 'Changes to this policy',
    paragraphs: [
      'We may update this policy as the site changes. The date at the top shows when it last changed. Continuing to use the site after a change means you accept the updated policy.',
    ],
  },
  {
    title: 'Contact',
    paragraphs: [
      'For questions or requests about your data, email us at the address below.',
    ],
    link: { label: 'support@towerhub.io', href: 'mailto:support@towerhub.io' },
  },
];

export function PrivacyPolicyPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="section" sx={styles.root}>
      <PageMeta
        title="Privacy Policy"
        description="What TowerHub collects, how it is used, and the choices you have."
      />
      <Typography variant="h1">Privacy Policy</Typography>
      <Typography variant="body2" sx={styles.updated}>Last updated {lastUpdated}</Typography>
      {sections.map((section) => (
        <Stack component="section" key={section.title} sx={styles.section}>
          <Typography variant="h2">{section.title}</Typography>
          {section.paragraphs?.map((text) => (
            <Typography key={text} sx={styles.text}>{text}</Typography>
          ))}
          {section.items && (
            <Typography component="ul" sx={styles.list}>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </Typography>
          )}
          {section.after?.map((text) => (
            <Typography key={text} sx={styles.text}>{text}</Typography>
          ))}
          {section.link && (
            <Link href={section.link.href} sx={styles.link}>
              {section.link.label}
            </Link>
          )}
        </Stack>
      ))}
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      gap: 3,
      maxWidth: theme.spacing(100),
    },
    updated: {
      color: theme.palette.text.muted,
    },
    section: {
      gap: 1.5,
    },
    text: {
      color: theme.palette.text.secondary,
    },
    list: {
      m: 0,
      pl: 3,
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      color: theme.palette.text.secondary,
    },
    link: {
      alignSelf: 'flex-start',
      minHeight: theme.spacing(5.5),
      display: 'inline-flex',
      alignItems: 'center',
    },
  };
}
