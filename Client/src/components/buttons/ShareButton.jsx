import ShareIcon from '@mui/icons-material/Share';
import { Button } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { useToast } from '../../utilities/hooks/useToast';

// Opens the device's share sheet with the link where there is one, and copies the link otherwise.
export function ShareButton({ title, url, label = 'Share' }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const showToast = useToast();

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      }
      catch {
        // Closing the share sheet without sharing rejects too, and needs no message.
      }
    }
    else {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied.', 'success');
      }
      catch {
        showToast('Couldn\'t copy the link.');
      }
    }
  }

  return (
    <Button startIcon={<ShareIcon />} onClick={share} sx={styles.root}>
      {label}
    </Button>
  );
}

function getStyles(theme) {
  return {
    root: {
      flexShrink: 0,
      minHeight: theme.spacing(5.5),
      whiteSpace: 'nowrap',
      color: theme.palette.text.secondary,
    },
  };
}
